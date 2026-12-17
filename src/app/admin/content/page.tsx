import { Suspense } from "react";
import { cn } from "cn";
import { ModerationButton } from "@/components/admin-controls";
import { DeskHeading } from "@/components/desk-heading";
import { PageSkeleton } from "@/components/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/auth-guards";
import { getModerationQueue } from "@/lib/queries";


const statusStyle = {
    PUBLISHED: "bg-poster/25 text-poster",
    SCHEDULED: "bg-signal/15 text-signal",
    DRAFT: "bg-muted text-muted-foreground",
} as const;


export default function ContentPage() {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <Content />
        </Suspense>
    );
}

async function Content() {
    await requireRole(["ADMIN"]);
    const articles = await getModerationQueue();

    return (
        <div className="space-y-8">
            <DeskHeading title="Content" description="Publish or pull a story. Changes go live immediately." />
            <Card className="rounded-2xl py-0">
                <Table>
                    <TableHeader>
                            <TableHead isRowHeader className="pl-4">Story</TableHead>
                            <TableHead className="hidden md:table-cell">Author</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="hidden text-right sm:table-cell">Views</TableHead>
                            <TableHead className="pr-4 text-right">Action</TableHead>
                    </TableHeader>
                    <TableBody>
                        {articles.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                                    No stories yet
                                </TableCell>
                            </TableRow>
                        ) : null}
                        {articles.map((article) => (
                            <TableRow key={article.id}>
                                <TableCell className="max-w-[16rem] pl-4 whitespace-normal sm:max-w-md">
                                    <span className="line-clamp-2 font-medium">
                                        {article.title}
                                    </span>
                                    <p className="text-xs text-muted-foreground md:table-cell">{article.category.name}</p>
                                </TableCell>
                                <TableCell className="hidden text-muted-foreground md:table-cell">
                                    {article.author.name}
                                </TableCell>
                                <TableCell>
                                    <Badge className={cn(
                                        "rounded-full capitalize",
                                        statusStyle[article.status]
                                    )}>{article.status.toLowerCase()}</Badge>
                                </TableCell>
                                <TableCell>
                                    {article.viewCount}
                                </TableCell>
                                <TableCell className="pr-4">
                                    <div className="flex justify-end gap-2">

                                        <ModerationButton id={article.id} status={article.status}/>
                                    </div>
                                </TableCell>
                            </TableRow>

                        ))}
                    </TableBody>
                </Table>
            </Card>
        </div>
    )
}