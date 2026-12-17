import { format } from "date-fns";
import Link from "next/link";
import { Suspense } from "react";
import { deskPanel } from "@/components/desk-panel";
import { EmptyState } from "@/components/empty-slate";
import { PageSkeleton } from "@/components/page-skeleton";
import { requireRole } from "@/lib/auth-guards";
import { getHistory } from "@/lib/queries";
import { cn } from "cn";


export default function HistoryPage() {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <HistoryList />
        </Suspense>
    )
}

async function HistoryList() {
    const user = await requireRole(["USER"]);
    const history = await getHistory(user.id)
    return (
        <div>
            <h1 className="font-sans text-2xl font-semibold tracking-tight text-foreground">History</h1>
            <p className="mt-1 text-sm text-muted-foreground">Pieces you have opened while signed in.</p>
            {history.length ? (
                <ul className={cn(deskPanel, "mt-4 divide-y divide-border px-2")}>
                    {history.map((article) => (
                        <li key={article.id} className="flex flex-wrap items-center justify-between gap-3
                        px-3 py-4">
                            <div className="min-w-0">
                                <Link href={`/article/${article.slug}`} className="font-medium
                                text-foreground hover:text-primary">
                                    {article.title}
                                </Link>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {article.authorName} - {article.categoryName}
                                </p>
                            </div>
                            <span className="text-sm text-muted-foreground">
                                {format(new Date(article.readAt), "MMM d, yyyy")}
                            </span>
                        </li>
                    ))}

                </ul>
            ) : (
                <div className="mt-4">
                    <EmptyState title="No reading history" body="Open a story and it will be
                 recorded here." href="/" action="Start reading" />
                </div>
            )}
        </div>
    )
}