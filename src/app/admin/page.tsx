import { BookOpen, Bookmark, Eye, ListChecks, Users } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { DeskHeading } from "@/components/desk-heading";
import { PageSkeleton } from "@/components/page-skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth-guards";
import { getAnalytics } from "@/lib/queries";

export default function AdminPage() {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <Analytics />
        </Suspense>
    )
}

async function Analytics() {
    await requireRole(["ADMIN"]);
    const stats = await getAnalytics();
    const cards = [
        { label: "Accounts", value: stats.users, icon: Users, note: `${stats.roles.USER ?? 0}
        reader -${stats.roles.WRITER ?? 0} writers - ${stats.roles.ADMIN ?? 0} admins`},
        { label: `Stories`, value: stats.articles, icon: BookOpen, note: `${stats.status.PUBLISHED ?? 0} 
        live - ${stats.status.SCHEDULED ?? 0} scheduled - ${stats.status.DRAFT ?? 0} drafts`},
        { label: "Recorded views", value: stats.views, icon: Eye, note: "Counted once per open"},
        { label: "Saves", value: stats.bookmarks, icon: Bookmark, note: "Stories kept by readers"},
        {label: "Quiz attempts", value: stats.attempts, icon: ListChecks, note: "Scored by signed-in readers"},
    ];
    const top = Math.max(...stats.popular.map((article) => article.viewCount), 1);

    return (
        <div className="space-y-8">
            <DeskHeading title="Analytics" description="A small picture of the publication."/>
            <div className="grid gap-3 sm:grid-col-2 xl:grid-cols-5">
                {cards.map((card) => (
                    <Card key={card.label} className="rounded-2xl">
                        <CardContent>
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-muted-foreground">{card.label}</p>
                                <span className="grid size-8 place-items-center rounded-full bg-primary/10
                                text-primary">
                                    <card.icon className="size-4"/>
                                </span>
                            </div>
                            <p className="mt-2 text-3xl font-semibold tracking-tight">
                                {card.value}
                            </p>
                            <span className="mt-1 text-xs text-muted-foreground">{card.note}</span>
                        </CardContent>
                    </Card>
                ))}
            </div>
            <Card className="rounded-2xl">
                <CardHeader>
                    <CardTitle className="text-lg font-semibold">Popular right now</CardTitle>
                    <CardDescription>The five most-read live stories.</CardDescription>
                </CardHeader>
                <CardContent>
                    {stats.popular.length ? (
                        <ol className="space-y-4">
                            {stats.popular.map((article, index) => (
                                <li key={article.id} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-3">
                                    <span className="text-sm font-semibold text-muted-foreground tabular-nums">
                                        {index + 1}
                                    </span>
                                    <div className="min-w-0">
                                        <Link href={`article/${article.slug}`} className="line-clamp-1 text-sm
                                        font-medium hover:text-primary">
                                            {article.title}
                                        </Link>
                                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                                            <div className="h-full order-left rounded-full bg-primary
                                            motion-safe:animate-[desk-fill_0.6s_ease-out]" style={{width: `${(
                                                article.viewCount / top ) * 100}%`}}/>
                                        </div>
                                    </div>
                                    <span className="text-sm text-muted-foreground tabular-nums">
                                        {article.viewCount.toLocaleString()}
                                    </span>
                                </li>
                            ))}
                        </ol>
                    ) : (
                        <p className="text-sm text-muted-foreground">No live stories yet.</p>
                    )}
                </CardContent>
            </Card>

        </div>
    )
}