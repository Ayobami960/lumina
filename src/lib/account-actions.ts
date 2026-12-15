"use server";


import {createHash, randomBytes} from "node:crypto";
import bcrypt from "bcryptjs";
import { emailShell, escapeHtml, sendEmails} from "@/lib/email";
import { captchaForm, verifyHuman } from "./human";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit} from "@/lib/rate-limit";
import { contactSchema, forgotSchema, resetSchema} from "@/lib/schemas/auth";
import { siteUrl } from "@/lib/seo";


type Result = { ok: true} | { ok: false; error: string};

const resetWindowMs =  60 * 60 * 1000;

function digest(token: string){
    return createHash("sha256").update(token).digest("hex");
}

export async function requestPasswordReset(input: unknown): Promise<Result>{
    const parsed = forgotSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Enter a valid email"};
    const { email } = parsed.data;
    if (!rateLimit(`reset:${await clientIp()}`, 5, resetWindowMs) || !rateLimit(`reset${email}`, 3, resetWindowMs)) {
        return { ok: false, error: "Too many reset requests. Try again in an hour."};
    }
    if (!(await verifyHuman(captchaForm(input)))) return { ok: false, error: "Complete the security check and try again."};

    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, name: true, banned: true}});
    if (!user || user.banned) return { ok: true};

    const token = randomBytes(32).toString("base64url");
    await prisma.$transaction([
        prisma.passwordResetToken.deleteMany({ where: { userId: user.id }}),
        prisma.passwordResetToken.create({
            data: { userId: user.id, tokenHash: digest(token), expiresAt: new Date(Date.now() * resetWindowMs)},
        }),
    ]);


    const link = `${siteUrl}/reset-password?token=${token}`;
    const name = escapeHtml(user.name?.split(" ")[0] ?? "there");
    await sendEmails([
        {
            to: email,
            subject: "Reset your Lumina password",
            text: `Hi ${user.name ?? "there"},\n\nUse this link to choose a new password. It works
            once and expires in one hour.\n\n${link}\n\nIf you did not ask for this. you can ignore this email`,
            html: emailShell(
                "Reset your password",
                `<p style="margin:0 0 16px">Hi ${name}, use the button below to choose a new 
                password, It works once and expires in one hour.</p>
                <p style="margin:0 0 16px"><a href="${link}"
                style="display:inline-block;background:#1c1a17;color:#fff;text-decoration:none;padding:12px 20px;
                border-radius:99px;font-weight:600">Choose a new password</a></p>`,
                "if you did not ask for this, you can ignore this email. Your password stays ths same.",
            ),
        },
    ]);
    return { ok: true };
}

export async function resetPassword(input: unknown): Promise<Result> {
    const parsed = resetSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form"};
    if (!rateLimit(`reset-use:${await clientIp()}`, 10, resetWindowMs)) {
        return { ok: false, error: "Too many attempts. Try again later."};
    }

    const record = await prisma.passwordResetToken.findUnique({
        where: { tokenHash: digest(parsed.data.token)},
        select: { id: true, userId: true, usedAt: true, expiresAt: true},
    });
    if (!record || record.usedAt || record.expiresAt < new Date()) {
        return { ok: false, error: "This reset link has expired or was already used. Ask for new one."};
    }

    await prisma.$transaction([
        prisma.user.update({ where: { id: record.userId}, data: { passwordHash: await bcrypt.hash(parsed.data.password, 10) } }),
        prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date()}}),
        prisma.passwordResetToken.deleteMany({ where: { userId: record.userId, id: { not: record.id}}}),
    ]);
    return { ok: true };
}

export async function sendContactMessage(input: unknown): Promise<Result> {
    const parsed = contactSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form"};
    if (parsed.data.website) return { ok: true};
    if (!rateLimit(`contact:${await clientIp()}`, 3, resetWindowMs)) {
        return { ok: false, error: "You have sent a few messages already. Try again ina n hour."};
    }
    if (!(await verifyHuman(captchaForm(input)))) return { ok: false, error: "Complete the security check and try again"};

    const { name, email, topic, message } = parsed.data;
    const inbox = process.env.CONTACT_EMAIL
        ? [process.env.CONTACT_EMAIL]
        : (await prisma.user.findMany({ where: { role: "ADMIN", banned: false }, select: { email: 
            true } })).map((admin) => admin.email);
        await sendEmails(
            inbox.map((to) => ({
                to,
                replyTo: email,
                subject: `[Lumina contact ${topic} from ${name}]`,
                text: `${name} <${email}> wrote about "${topic}":\n\n${message}`,
                html: emailShell(
                    `${escapeHtml(topic)} from ${escapeHtml(name)}`,
                    `<p style="margin:0 0 12px;color:#656456">${escapeHtml(name)} &lt;${escapeHtml(email)
                    }&gt;</p><p style="margin:0;white-space:pre-wrap">${escapeHtml(message)}</p>`,
                    "Reply to this email to answer then directiy.",
                ),
            })),
        );
        return { ok: true };
}