import React, { Suspense } from "react";
import { DeskChrome, DeskNote, } from "@/components/desk-chrome";
import { PageSkeleton } from "@/components/page-skeleton";
import { requireRole } from "@/lib/auth-guards";
import { getAttempts, getBookmarks, getHistory, getNotifications } from "@/lib/queries";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
    title: "Desk",
    description: "Your Lumina desk",
    path: "/dashboard",
    noIndex: true,
});

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <Suspense fallback={<PageSkeleton/>}>
            <Frame>{children}</Frame>
        </Suspense>
    )
}

async function Frame({ children }: { children: React.ReactNode }) {
    const user = await requireRole(["USER"]);
    const [history, saved, attempts, alerts] = await Promise.all([getHistory(user.id),
        getBookmarks(user.id), getAttempts(user.id), getNotifications(user.id)]);
        const news: DeskNote[] = alerts.map((item) => ({
            id: `note-${item.id}`,
            href: item.href,
            title: item.title,
            body: item.body,
            at: item.createdAt.toISOString(),
            unread: !item.readAt
        }));
        const activity: DeskNote[] = [
            ...history.slice(0, 5).map((item) => ({
                id: `read-${item.id}`,
                href: `/article/${item.slug}`,
                title: item.title,
                body: "You opened this story",
                at: item.readAt
            })),
            ...saved.slice(0, 5).map((item) => ({
                id: `save-${item.id}`,
                href: `/article/${item.slug}`,
                title: item.title,
                body: "Saved to your desk",
                at: item.savedAt
            })),
            ...attempts.slice(0, 5).map((item) => ({
                id: `Quiz-${item.id}`,
                href: `/article/${item.quiz.article.slug}`,
                title: item.quiz.article.title,
                body: `Quiz score ${item.score}/${item.total}`,
                at: item.createdAt.toISOString(),
            })),
        ].sort((a, b) => +new Date(b.at) - +new Date(a.at)).slice(0, 8);
        const notes = [...news.slice(0, 10), ...activity];

    return (
        <DeskChrome name={user.name} image={user.image} role={user.role} notes={notes}>
            {children}
        </DeskChrome>
    )
}