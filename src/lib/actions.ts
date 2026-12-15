"use server";

import { revalidatePath, updateTag } from "next/cache";
import bcrypt from "bcryptjs";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import type { RoleName } from "@/types";
import { emailReady, emailShell, escapeHtml, sendEmails, unsubscribeUrl } from "@/lib/email"
import { isFollowing, notifyFollowers } from "@/lib/follows";
import { captchaForm, verifyHuman } from "./human";
import { uniqueUserSlug } from "./people";
import { getPublishedArticles, getReactions } from "@/lib/queries"
import type { Reactions, ThreadComment } from "@/lib/conversation";
import { prisma } from "./prisma";
import { clientIp, rateLimit } from "./rate-limit";
import { siteUrl } from "@/lib/seo";
import { requireRole, requireUser, currentUser } from "@/lib/auth-guards";
import { isPublic, plainText, sanitizeDoc, scoreQuiz, slugify } from "./logic";
import { profileSchema, registerSchema } from "./schemas/auth";
import { articleSchema, questionSchema, settingsSchema, taxonomySchema } from "@/lib/schemas/article";


export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };


function firstIssue(error: { issues: { message: string }[] }): string {
    return error.issues[0]?.message ?? "Check the form"
}

function bustContent() {
    updateTag("articles");
    updateTag("taxonomy");
}


async function uniqueSlug(title: string, currentId?: string): Promise<string> {
    const base = slugify(title);
    let slug = base;
    let n = 2;
    for (; ;) {
        const found = await prisma.article.findUnique({ where: { slug }, select: { id: true } });
        if (!found || found.id === currentId) return slug;
        slug = `${base}-${n++}`;
    }
}

export async function registerUser(input: unknown): Promise<ActionResult> {
    const parsed = registerSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
    if (!rateLimit(`register:${await clientIp()}`, 5, 60 * 60 * 1000)) {
        return { ok: false, error: "Too many sign-ups from this network. Try again later." }
    }
    if (!(await verifyHuman(captchaForm(input)))) return { ok: false, error: "Complete the security check and try again." }
    const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (existing) return { ok: false, error: "An account with that email already exists" };
    await prisma.user.create({
        data: {
            name: parsed.data.name,
            slug: await uniqueUserSlug(parsed.data.name),
            email: parsed.data.email,
            passwordHash: await bcrypt.hash(parsed.data.password, 10),
            role: "USER",
        },
    });
    return { ok: true };
};


// export async function saveArticle(input: unknown): Promise<ActionResult<{ id: string }>> {
//     const user = await requireRole(["WRITER", "ADMIN"]);
//     const parsed = articleSchema.safeParse(input);
//     if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };

//     const values = parsed.data;
//     const existing = values.id
//         ? await prisma.article.findUnique({
//             where: { id: values.id },
//             select: { id: true, authorId: true, slug: true, publishedAt: true },
//         })
//         : null;
//     if (values.id && (!existing || (existing.authorId !== user.id && user.role !== "ADMIN"))) {
//         return { ok: false, error: "Article not found" };
//     }

//     const tagNames = [...new Set(values.tags.map((tag) => tag.trim()).filter(Boolean))];
//     const scheduledAt = values.status === "SCHEDULED" && values.scheduledAt
//         ? new Date(values.scheduledAt)
//         : null;

//     try {
//         const id = await prisma.$transaction(async (transaction) => {
//             const categorySlug = slugify(values.category);
//             const category = await transaction.category.upsert({
//                 where: { slug: categorySlug },
//                 update: { name: values.category },
//                 create: { name: values.category, slug: categorySlug },
//                 select: { id: true },
//             });
//             const tags = await Promise.all(tagNames.map((name) => {
//                 const slug = slugify(name);
//                 return transaction.tag.upsert({
//                     where: { slug },
//                     update: { name },
//                     create: { name, slug },
//                     select: { id: true },
//                 });
//             }));

//             const commonData = {
//                 title: values.title,
//                 excerpt: values.excerpt,
//                 content: JSON.parse(JSON.stringify(values.content)) as Prisma.InputJsonValue,
//                 coverImage: values.coverImage,
//                 status: values.status,
//                 publishedAt: values.status === "PUBLISHED" ? existing?.publishedAt ?? new Date() : null,
//                 scheduledAt,
//                 videoUrl: values.videoUrl || null,
//                 audioUrl: values.audioUrl || null,
//                 keyPoints: values.keyPoints?.filter(Boolean) ?? [],
//                 categoryId: category.id,
//             };

//             const article = existing
//                 ? await transaction.article.update({
//                     where: { id: existing.id },
//                     data: {
//                         ...commonData,
//                         tags: {
//                             deleteMany: {},
//                             create: tags.map(({ id: tagId }) => ({ tag: { connect: { id: tagId } } })),
//                         },
//                     },
//                     select: { id: true },
//                 })
//                 : await transaction.article.create({
//                     data: {
//                         ...commonData,
//                         tags: {
//                             create: tags.map(({ id: tagId }) => ({ tag: { connect: { id: tagId } } })),
//                         },
//                         slug: await (async () => {
//                             const base = slugify(values.title);
//                             let slug = base;
//                             let suffix = 1;
//                             while (await transaction.article.findUnique({ where: { slug }, select: { id: true } })) {
//                                 slug = `${base}-${suffix++}`;
//                             }
//                             return slug;
//                         })(),
//                         authorId: user.id,
//                     },
//                     select: { id: true },
//                 });

//             if (values.questions.length > 0) {
//                 const quizData = {
//                     title: values.quizTitle?.trim() || "Check what stuck",
//                     questions: JSON.parse(JSON.stringify(values.questions)) as Prisma.InputJsonValue,
//                 };
//                 await transaction.quiz.upsert({
//                     where: { articleId: article.id },
//                     create: { articleId: article.id, ...quizData },
//                     update: quizData,
//                 });
//             } else {
//                 await transaction.quiz.deleteMany({ where: { articleId: article.id } });
//             }
//             return article.id;
//         });

//         updateTag("articles");
//         revalidatePath("/writer", "layout");
//         revalidatePath(`/writer/articles/${id}`);
//         return { ok: true, data: { id } };
//     } catch {
//         return { ok: false, error: "Could not save this story" };
//     }
// }

export async function saveArticle(input: unknown): Promise<ActionResult<{ id: string; slug: string }>> {
    const user = await requireRole(["WRITER", "ADMIN"]);
    const parsed = articleSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
    const data = parsed.data;
    const articleId = data.id || undefined;
    const content = sanitizeDoc(data.content);
    if (data.status !== "DRAFT" && plainText(content).length < 40) {
        return { ok: false, error: "Write a little more before publishing" }
    }

    const existing = articleId
        ? await prisma.article.findFirst({
            where: { id: articleId, ...(user.role === "ADMIN" ? {} : { authorId: user.id }) },
            select: { id: true, publishedAt: true },
        })
        : null;
    if (articleId && !existing) return { ok: false, error: 'That story is not your to edit' };

    const category = await prisma.category.upsert({
        where: { slug: slugify(data.category) },
        update: { name: data.category.trim() },
        create: { name: data.category.trim(), slug: slugify(data.category) },
    });
    const tagNames = [...new Set(data.tags.map((tag) => tag.trim()).filter(Boolean))];
    const tags = [];
    for (const name of tagNames) {
        tags.push(
            await prisma.tag.upsert({
                where: { slug: slugify(name) },
                update: { name },
                create: { name, slug: slugify(name) },
            }),
        );
    }

    const slug = await uniqueSlug(data.title, articleId);
    const scheduledAt = data.status === "SCHEDULED" && data.scheduledAt ? new Date(data.scheduledAt) : null;
    const publishedAt = data.status === "DRAFT" ? null : data.status === "PUBLISHED" ? (existing?.publishedAt ??
        new Date()) : scheduledAt;

    const saved = articleId ? await prisma.article.update({
        where: { id: articleId },
        data: {
            title: data.title,
            slug,
            excerpt: data.excerpt,
            content: content as Prisma.InputJsonValue,
            coverImage: data.coverImage,
            status: data.status,
            scheduledAt,
            publishedAt,
            videoUrl: data.videoUrl || null,
            audioUrl: data.audioUrl || null,
            keyPoints: data.keyPoints?.filter(Boolean),
            categoryId: category.id,
            tags: { deleteMany: {}, create: tags.map((tag) => ({ tagId: tag.id })) },
        },
    })
        : await prisma.article.create({
            data: {
                title: data.title,
                slug,
                excerpt: data.excerpt,
                content: content as Prisma.InputJsonValue,
                coverImage: data.coverImage || "/cover-fallback.svg",
                status: data.status,
                scheduledAt,
                publishedAt,
                videoUrl: data.videoUrl || null,
                audioUrl: data.audioUrl || null,
                keyPoints: data.keyPoints?.filter(Boolean) ?? [],
                authorId: user.id,
                categoryId: category.id,
                tags: { create: tags.map((tag) => ({ tagId: tag.id })) },
            },
        });

    if (data.questions.length) {
        await prisma.quiz.upsert({
            where: { articleId: saved.id },
            update: { title: data.quizTitle || "Quiz", questions: data.questions as Prisma.InputJsonValue },
            create: {
                articleId: saved.id,
                title: data.quizTitle || "Quiz",
                questions: data.questions as Prisma.InputJsonValue,
            },
        });
    } else {
        await prisma.quiz.deleteMany({ where: { articleId: saved.id } });
    }

    await notifyFollowers(saved.id);
    bustContent();
    return { ok: true, data: { id: saved.id, slug: saved.slug } };
}





export async function deleteArticle(id: string): Promise<ActionResult> {
    const user = await requireRole(["WRITER", "ADMIN"]);
    const article = await prisma.article.findUnique({
        where: { id },
        select: { id: true, authorId: true },
    });
    if (!article) return { ok: false, error: "Story not found" };
    await prisma.article.delete({ where: { id } });
    bustContent();
    return { ok: true };
}

export async function setArticleStatus(id: string, status: "DRAFT" | "PUBLISHED"): Promise<ActionResult> {
    await requireRole(["ADMIN"]);
    await prisma.article.update({
        where: { id },
        data: {
            status,
            publishedAt: status === "PUBLISHED" ? new Date() : null,
            scheduledAt: null,
        },
    });
    if (status === "PUBLISHED") await notifyFollowers(id);
    bustContent();
    return { ok: true }
}

export async function recordView(slug: string): Promise<void> {
    const article = await prisma.article.findUnique({
        where: { slug },
        select: { id: true, status: true, scheduledAt: true },
    });
    if (!article || !isPublic(article.status, article.scheduledAt)) return;
    await prisma.article.update({ where: { id: article.id }, data: { viewCount: { increment: 1 } } });
    const user = await currentUser();
    if (!user) return;
    await prisma.readingHistory.upsert({
        where: { userId_articleId: { userId: user.id, articleId: article.id } },
        update: { readAt: new Date() },
        create: { userId: user.id, articleId: article.id },
    });
    revalidatePath("/dashboard", "layout");
}

export async function toggleBookmark(articleId: string): Promise<ActionResult<{ saved: boolean }>> {
    const user = await requireUser();
    const where = { userId_articleId: { userId: user.id, articleId } };
    const existing = await prisma.bookmark.findUnique({ where, select: { userId: true } });
    if (existing) {
        await prisma.bookmark.delete({ where });
        revalidatePath("/dashboard", "layout");
        return { ok: true, data: { saved: false } };
    }
    await prisma.bookmark.create({ data: { userId: user.id, articleId } });
    revalidatePath("/dashboard", "layout");
    return { ok: true, data: { saved: true } };

}

export async function submitQuiz(
    quizId: string,
    answers: number[],
): Promise<ActionResult<{ score: number; total: number; detail: boolean[] }>> {
    const user = await requireUser();
    const quiz = await prisma.quiz.findUnique({ where: { id: quizId } });
    if (!quiz) return { ok: false, error: "Quiz not found" };
    const questions = questionSchema.array().safeParse(quiz.questions);
    if (!questions.success) return { ok: false, error: "This quiz is misconfigured" };
    const result = scoreQuiz(questions.data, answers);
    await prisma.quizAttempt.create({
        data: { quizId, userId: user.id, score: result.score, total: result.total },
    });
    revalidatePath("/dashboard", "layout");
    return { ok: true, data: result };
}

export async function updateProfile(input: unknown): Promise<ActionResult> {
    const user = await requireUser();
    const parsed = profileSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
    const { name, bio, dateOfBirth, location, website, phone } = parsed.data;
    await prisma.user.update({
        where: { id: user.id },
        data: {
            name,
            bio: bio || null,
            dateOfBirth: dateOfBirth ? new Date(`${dateOfBirth}T00:00:00.000Z`) : null,
            location: location || null,
            website: website || null,
            phone: phone || null,
            slug: user.slug ?? (await uniqueUserSlug(name, user.id)),
        },
    });
    updateTag("articles");
    updateTag("authors");
    revalidatePath("/dashboard", "layout");
    return { ok: true };
}

export async function updateSettings(input: unknown): Promise<ActionResult> {
    await requireRole(["ADMIN"]);
    const parsed = settingsSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
    await prisma.siteSetting.upsert({
        where: { id: 1 },
        update: parsed.data,
        create: { id: 1, ...parsed.data },
    });
    updateTag("settings");
    return { ok: true };
}

export async function updateUserRole(userId: string, role: RoleName): Promise<ActionResult> {
    const admin = await requireRole(["ADMIN"]);
    if (admin.id === userId && role !== "ADMIN") {
        return { ok: false, error: "Keep your admin role" };
    }
    await prisma.user.update({ where: { id: userId }, data: { role } });
    return { ok: true };
}

export async function setUserBanned(userId: string, banned: boolean): Promise<ActionResult> {
    const admin = await requireRole(["ADMIN"]);
    if (admin.id === userId) return { ok: false, error: "You can't ban yourself" };
    await prisma.user.update({ where: { id: userId }, data: { banned } });
    return { ok: true };
}

export async function createCategory(input: unknown): Promise<ActionResult> {
    await requireRole(["WRITER", "ADMIN"]);
    const parsed = taxonomySchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
    await prisma.category.upsert({
        where: { slug: slugify(parsed.data.name) },
        update: { name: parsed.data.name, description: parsed.data.description || null },
        create: {
            name: parsed.data.name,
            slug: slugify(parsed.data.name),
            description: parsed.data.description || null,
        },
    });
    updateTag("taxonomy");
    return { ok: true };
}

export async function createTag(name: string): Promise<ActionResult> {
    await requireRole(["WRITER", "ADMIN"]);
    const parsed = taxonomySchema.pick({ name: true }).safeParse({ name });
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
    await prisma.category.upsert({
        where: { slug: slugify(parsed.data.name) },
        update: { name: parsed.data.name },
        create: { name: parsed.data.name, slug: slugify(parsed.data.name) },
    });
    updateTag("taxonomy");
    return { ok: true };
}




export async function toggleFollow(kind: "CATEGORY" | "AUTHOR", targetId: string): Promise<ActionResult<{ following: boolean }>> {
    const user = await currentUser();
    if (!user) return { ok: false, error: "Sign in to follow" };
    if (kind === "AUTHOR" && targetId === user.id) return { ok: false, error: "You cannot follow yourself" };
    const exists = kind === "CATEGORY"
        ? await prisma.category.findUnique({ where: { id: targetId }, select: { id: true } })
        : await prisma.user.findFirst({ where: { id: targetId, banned: false }, select: { id: true } });
    if (!exists) return { ok: false, error: "Nothing to follow there" };
    const key = { userId_kind_targetId: { userId: user.id, kind, targetId } };
    if (await isFollowing(user.id, kind, targetId)) {
        await prisma.follow.delete({ where: key });
        revalidatePath("/dashboard", "layout");
        return { ok: true, data: { following: false } };
    }
    await prisma.follow.create({ data: { userId: user.id, kind, targetId } });
    revalidatePath("/dashboard", "layout");
    return { ok: true, data: { following: false } };
}

export async function markNotificationsRead(): Promise<void> {
    const user = await currentUser();
    if (!user) return;
    await prisma.notification.updateMany({
        where: {
            userId: user.id, readAt: null, createdAt: {
                lte: new Date()
            }
        }, data: { readAt: new Date() }
    });
}

const commentSchema = z.object({
    articleId: z.string().min(1),
    parentId: z.string().min(1).nullish(),
    body: z.string().trim().min(2, "Write a little more").max(2000, "Keep comments under  2,000 characters"),
});

async function publicArticle(id: string) {
    const article = await prisma.article.findUnique({
        where: { id },
        select: { id: true, slug: true, title: true, authorId: true, status: true, scheduledAt: true }
    });
    return article && isPublic(article.status, article.scheduledAt) ? article : null;
}

function snippet(text: string, length = 140): string {
    const flat = text.replace(/\$+/g, " ").trim();
    return flat.length > length ? `${flat.slice(0, length - 1)}_` : flat;
}


export async function addComment(input: unknown): Promise<ActionResult<{ comment: ThreadComment }>> {
    const user = await currentUser();
    if (!user) return { ok: false, error: "Sign in to join the conversation" };
    const parsed = commentSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) }
    if (!rateLimit(` comment:${user.id}`, 8, 10 * 60 * 1000)) return {
        ok: false, error:
            "You are commenting fast. Give it a few minutes"
    };
    const article = await publicArticle(parsed.data.articleId)
    if (!article) return { ok: false, error: "Story not found" };

    let parent: { id: string; userId: string } | null = null;
    if (parsed.data.parentId) {
        const found = await prisma.comment.findFirst({
            where: { id: parsed.data.parentId, articleId: article.id, hidden: false },
            select: { id: true, parentId: true, userId: true },
        });
        if (!found) return { ok: false, error: "That comment is on longer here" };
        // Replies stay one level deep: answering a reply joins its thread
        parent = found.parentId ? await prisma.comment.findUnique({
            where: { id: found.parentId },
            select: { id: true, userId: true }
        }) : found;
        if (!parent) return { ok: false, error: "That comment is no longer here" }
    }

    const created = await prisma.comment.create({
        data: { articleId: article.id, userId: user.id, body: parsed.data.body, parentId: parent?.id ?? null },
        select: { id: true, body: true, createdAt: true, parentId: true },
    });

    const href = `/article/${article.slug}#comment-${created.id}`;
    const notify = parent
        ? parent.userId !== user.id && {
            userId: parent.userId, title: `${user.name} replied to 
            your comment`, body: snippet(created.body), href
        }
        : article.authorId !== user.id && {
            userId: article.authorId, title: `New comment on "${article.title}`,
            body: `${user.name}: ${snippet(created.body)}`, href
        };
    if (notify) await prisma.notification.create({ data: notify });

    revalidatePath(`article/${article.slug}`);
    return {
        ok: true,
        data: {
            comment: {
                ...created,
                createdAt: created.createdAt.toISOString(),
                author: { id: user.id, name: user.name, slug: user.slug, image: user.image, role: user.role },
                likes: 0,
                liked: false,
                replies: [],
            },
        },
    };
}


/** Sets the reader's reaction to exactly 'wind' (null clears it). so repeated or reordered class agree */
export async function reactToArticle(input: unknown): Promise<ActionResult<Reactions>> {
    const user = await currentUser();
    if (!user) return { ok: false, error: "Sign in to react to stories" };
    const parsed = z.object({ articleId: z.string().min(1), kind: z.enum(["LIKE", "DISLIKE"]).nullable() }).safeParse(input);
    if (!parsed.success) return { ok: false, error: "Pick like or dislike" };
    if (!rateLimit(`react:${user.id}`, 40, 60 * 1000)) return { ok: false, error: "Slow down a little" };
    const article = await publicArticle(parsed.data.articleId);
    if (!article) return { ok: false, error: "Story not found" };

    const { kind } = parsed.data;
    if (kind) {
        await prisma.articleReaction.upsert({
            where: { userId_articleId: { userId: user.id, articleId: article.id } },
            create: { userId: user.id, articleId: article.id, kind },
            update: { kind },
        });
    } else {
        await prisma.articleReaction.deleteMany({ where: { userId: user.id, articleId: article.id } });
    }
    return { ok: true, data: await getReactions(article.id, user.id) }
}

/** Sets whether the reader likes a comment */
export async function setCommentLike(input: unknown): Promise<ActionResult<{ liked: boolean; likes: number }>> {
    const user = await currentUser();
    if (!user) return { ok: false, error: "Sign in to like comments." };
    const parsed = z.object({ commentId: z.string().min(1), liked: z.boolean() }).safeParse(input)
    if (!parsed.success) return { ok: false, error: "Comment not found" };
    if (!rateLimit(`comment-like:${user.id}`, 60, 60 * 1000)) return { ok: false, error: "Slow down a little" }
    const { commentId, liked } = parsed.data;
    const comment = await prisma.comment.findFirst({
        where: { id: commentId, hidden: false },
        select: { id: true }
    });
    if (!comment) return { ok: false, error: "Comment not found" };

    if (liked) await prisma.commentLike.createMany({
        data: { userId: user.id, commentId },
        skipDuplicates: true
    });
    else await prisma.commentLike.deleteMany({ where: { userId: user.id, commentId } });
    const likes = await prisma.commentLike.count({ where: { commentId } });
    return { ok: true, data: { liked, likes } };
}

export async function deleteComment(id: string): Promise<ActionResult> {
    const user = await currentUser();
    if (!user) return { ok: false, error: "Sign in first" };
    const comment = await prisma.comment.findUnique({
        where: { id }, select: {
            userId: true,
            article: { select: { slug: true } }
        }
    });
    if (!comment) return { ok: false, error: "Comment not found" };
    if (comment.userId !== user.id && user.role !== "ADMIN") return { ok: false, error: "That comment is not yours" };
    await prisma.comment.delete({ where: { id } });
    revalidatePath(`/article/${comment.article.slug}`);
    revalidatePath("/admin/comments");
    return { ok: true };
}

export async function setCommentHidden(id: string, hidden: boolean): Promise<ActionResult> {
    await requireRole(["ADMIN"]);
    const comment = await prisma.comment.update({
        where: { id }, data: { hidden }, select: {
            article: { select: { slug: true } }
        }
    });
    revalidatePath(`/article/${comment.article.slug}`);
    revalidatePath("/admin/comments");
    return { ok: true };
}

export async function subscribe(input: unknown): Promise<ActionResult<{ message: string }>> {
    const parsed = z.object({
        email: z.string().trim().email("Enter a valid email").max(200),
        source: z.string().max(40).optional()
    }).safeParse(input);
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
    if (!rateLimit(`subscribe:${await clientIp()}`, 5, 60 * 60 * 1000)) return { ok: false, error: "Too many tries. Try again later." };
    const email = parsed.data.email.toLowerCase();
    const user = await currentUser();
    const existing = await prisma.subscriber.findUnique({ where: { email } });
    if (existing && !existing.unsubscribedAt) return { ok: true, data: { message: "You are already on the list." } };
    const linkedUser = user?.email === email ? user.id : (await prisma.user.findUnique({
        where:
            { email }, select: { id: true }
    }))?.id;
    await prisma.subscriber.upsert({
        where: { email },
        update: { unsubscribedAt: null, userId: linkedUser ?? existing?.userId ?? null },
        create: { email, source: parsed.data.source ?? "footer", userId: linkedUser ?? null },
    });
    await sendEmails([
        {
            to: email,
            subject: "You are on the Lumna list",
            text: `Thanks for subscribing, One email a week with the stories worth finishing.\n\n
            Unsubscribe: ${unsubscribeUrl(email)}`,
            html: emailShell(
                "You are on the list",
                `<p style="line-height:1.6;margin:0">Thanks for subscribing. Expect one email a week
                    with the stories worth finishing. picked by the editors.</p>`,
                `<a href=${unsubscribeUrl(email)}" style="color:#7a7465">unsubscribe</a>`,
            ),
        },
    ]);
    return {
        ok: true, data: {
            message: existing ? "Welcome back. You are subscribed again." :
                "You are subscribed. Look out for the next issue."
        }
    }
}

export async function setNewsletter(on: boolean): Promise<ActionResult> {
    const user = await requireUser();
    if (on) {
        await prisma.subscriber.upsert({
            where: { email: user.email },
            update: { unsubscribedAt: null, userId: user.id },
            create: { email: user.email, userId: user.id, source: "desk" },
        });
    } else {
        await prisma.subscriber.updateMany({
            where: { email: user.email }, data: {
                unsubscribedAt: new Date()
            }
        });
    }
    revalidatePath("/dashboard/settings");
    return { ok: true };
}

export async function sendDigest(): Promise<ActionResult<{ sent: number; stories: number }>> {
    await requireRole(["ADMIN"]);
    if (!emailReady()) return { ok: false, error: "Add RESEND_APT_KEY and EMAIL_FROM to .env to send email. " };
    const since = new Date(Date.now() - 7 * 86_400_000);
    const stories = (await getPublishedArticles())
        .filter((story) => story.publishedAt && new Date(story.publishedAt) >= since)
        .sort((a, b) => b.viewCount - a.viewCount)
        .slice(0, 5);
    if (!stories.length) return { ok: false, error: "Nothing was published in the last 7 day." }
    const subscribes = await prisma.subscriber.findMany({
        where: { unsubscribedAt: null },
        select: { email: true }
    })

    const list = stories.map((story) => `<p style="margin: 0 0 18px"><a href="${siteUrl}/article/${story.slug}"
    style="color:#1c1a17;font-weight:600;font-size:17px;text-decoration:none>${escapeHtml(
        story.title)}</a><br><span style="color:#7a746b;font-size:14px">${escapeHtml(story.categoryName)} - ${escapeHtml(story.authorName)}</span><br><span
    style="font-size:14px;line-height:1.5">${escapeHtml(story.excerpt)}</span></p>`).join("");

    const text = stories.map((story) => `${story.title}\n${siteUrl}/article/${story.slug}`).join("\n\n");
    const { sent } = await sendEmails(
        subscribes.map(({ email }) => ({
            to: email,
            subject: `This week on Lumina`,
            text: `${text}\n\nUnsubscribe: ${stories[0]!.title}`,
            html: emailShell("This week on Lumina", list, `<a href="${unsubscribeUrl(email)}" style="color:#7a746b">Unsubscribe</a>`)
        })),
    );
    return { ok: true, data: { sent, stories: stories.length}};
}