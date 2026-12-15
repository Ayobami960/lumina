import { format } from "date-fns";
import { Eye, PenLine } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { cn } from "cn";
import { DeskHeading } from "@/components/desk-heading";
import { EmptyState } from "@/components/empty-slate";
import { PageSkeleton } from "@/components/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { requireRole } from "@/lib/auth-guards";
import { getWritableArticles } from "@/lib/queries";
import Image from "next/image";


const statusStyle = {
    PUBLISHED: "bg-poster/15 text-poster",
    SCHEDULED: "bg-signal/15 text-signal",
    DRAFT: "bg-muted text-muted-foreground",
} as const;


export default function WriterPage() {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <Stories />
        </Suspense>
    )
}

async function Stories() {
    const user = await requireRole(["WRITER", "ADMIN"]);
    const articles = await getWritableArticles(user.id, user.role === "ADMIN");
    const counts = {
        PUBLISHED: articles.filter((article) => article.status === "PUBLISHED").length,
        SCHEDULED: articles.filter((article) => article.status === "SCHEDULED").length,
        DRAFT: articles.filter((article) => article.status === "DRAFT").length,
    };

    return (
        <div className="space-y-8">
            <DeskHeading
                title="Stories"
                description={user.role === "ADMIN" ?
                    "Every story on Lumina. Drafts stay off the site until they are published." :
                    "Your draft, scheduled pieces, and what is already live"
                }
                action={
                    <Button size="lg" className="rounded-full px-4">
                        <Link href="/writer/new" className="flex  gap-2">
                            <PenLine />
                            New story
                        </Link>
                    </Button>
                }
            />
            <div className="grid grid-cols-3 gap-3">
                {(Object.keys(counts) as (keyof typeof counts)[]).map((status) => (
                    <Card key={status} size="sm" className="rounded-2xl">
                        <CardContent>
                            <p className="text-xs text-muted-foreground capitalize sm:text-sm">{status.toLowerCase()}</p>
                            <p className="mt-1 text-2xl font-semibold tracking-tight">{counts[status]}</p>
                        </CardContent>
                    </Card>
                ))}
            </div>
            {articles.length ? (
                <ul className="grid gap-3">
                    {articles.map((article) => (
                        <li key={article.id}>
                            <Card className="flex-row items-center gap-4 rounded-2xl p-3 transition-shadow
                            hover:shadow-md sm:p-4">
                                <Link href={`/writer/articles/${article.id}`} className="relative hidden
                                aspect-4/3 w-28 shrink-0 overflow-x-hidden rounded-xl bg-muted sm:block">
                                <Image src={article.coverImage || "/cover-fallback.svg"} alt="" fill className="object-cover" sizes="112px"/>
                                </Link>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Badge className={cn("rounded-full capitalize", statusStyle[article.status])}>
                                            {article.status.toLowerCase()}
                                        </Badge>
                                        <span className="text-xs text-muted-foreground">{article.category.name}</span>
                                    </div>
                                    <Link href={`/writer/articles/${article.id}`} className="mt-1.5
                                    line-clamp-2 text-base font-semibold tracking-tight hover:text-primary
                                    sm:text-lg">
                                    {article.title}
                                    </Link>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        {article.author.name} - Updated {format(article.updatedAt, "MMM d, yyyy")}
                                        {article.status === "SCHEDULED" && article.scheduledAt ? ` Goes live ${format(article.scheduledAt, "MMM d, h:mm a")}` : ""}
                                    </p>
                                </div>
                                <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row
                                sm:items-center">
                                    {article.status === "PUBLISHED" ? (
                                        <Button variant="ghost" size="sm" className="text-muted-foreground">
                                            <Link href={`/article/${article.slug}`} className="flex items-center  gap-1">
                                            <Eye/>
                                            <span className="hidden sm:inline">view</span>
                                            </Link>
                                        </Button>
                                    ) : null}
                                    <Button variant="outline" size="sm">
                                        <Link href={`/writer/articles/${article.id}`}>
                                        Edit
                                        </Link>
                                    </Button>
                                </div>
                            </Card>
                        </li>
                    ))}
                </ul>
            ) : (
                <EmptyState title="No stories yet" body="Start with a draft. It stays off the site
                until you publish it." href="/writer/new" action="Write one"/>
            )}
        </div>
    );
}




