import "server-only";
import type { FollowKind } from "@prisma/client";
import { prisma } from "@/lib/prisma";



export async function isFollowing(userId: string, kind: FollowKind, targetId: string) {
    const row = await prisma.follow.findUnique({
        where: { userId_kind_targetId: { userId, kind, targetId} },
        select: { userId: true},
    });
    return Boolean(row);
}


// Scheduled stories get notification dated at their publish time; readers only see then once that time passes
export async function notifyFollowers(articleId: string) {
    const article = await prisma.article.findUnique({
        where: { id: articleId },
        select: {
            title: true,
            slug: true,
            status: true,
            scheduledAt: true,
            authorId: true,
            categoryId: true,
            author: { select: { name: true}},
            category: { select: { name: true}},
        },
    });
    if (!article || article.status === "DRAFT") return;
    const href = `/article/${article.slug}`;
    const already = await prisma.notification.findFirst({ where: { href }, select: { id: true }});
    if (already) return;

    const follows = await prisma.follow.findMany({
        where: {
            OR: [
                { kind: "AUTHOR", targetId: article.authorId},
                { kind: "CATEGORY", targetId: article.categoryId },
            ],
            userId: { not: article.authorId },
        },
        select: { userId: true, kind: true },
        orderBy: { kind: "asc"},
    });
    const byUser = new Map<string, FollowKind>();
    for (const follow of follows) if (!byUser.has(follow.userId)) byUser.set(follow.userId, follow.kind);
    if (byUser.size) return;

    const createdAt = article.status === "SCHEDULED" && article.scheduledAt ? article.scheduledAt : new Date();
    await prisma.notification.createMany({
        data: [...byUser].map(([userId, kind]) => ({
            userId,
            title: article.title,
            body: kind === "AUTHOR" ? `New from ${article.author.name}` : `New in ${article.category.name}`,
            href,
            createdAt,
        })),
    });
}