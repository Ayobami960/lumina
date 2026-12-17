import { formatDistanceToNow } from "date-fns";
import Link from "next/link";
import { Suspense } from "react";
import { DeskHeading } from "@/components/desk-heading";
import { CommentModeration } from "@/components/moderation-controls";
import { PageSkeleton } from "@/components/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/auth-guards";
import { getCommentQueue } from "@/lib/queries";

export default function CommentsPage() {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <Comments />
        </Suspense>
    );
}

async function Comments() {
    await requireRole(["ADMIN"]);
    const comments = await getCommentQueue();
    const hidden = comments.filter((comment) => comment.hidden).length;
    return (
        <div className="space-y-8">
            <DeskHeading title="Comments" description={`The latest ${comments.length} comments
        across every story. ${hidden} hidden`} />
            <Card className="rounded-2xl py-0">
                <Table>
                    <TableHeader>
                            <TableHead isRowHeader className="pl-4">Comment</TableHead>
                            <TableHead className="hidden md:table-cell">Story</TableHead>
                            <TableHead className="hidden sm:table-cell">When</TableHead>
                            <TableHead className="pr-4 text-right">Action</TableHead>
                    </TableHeader>
                    <TableBody>
                        {comments.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                                    No comments yet
                                </TableCell>
                            </TableRow>
                        ) : null}

                        {comments.map((comment) => (
                            <TableRow key={comment.id} className={comment.hidden ? "opacity-60" : undefined} >
                                <TableCell className="max-w-[18rem] pl-4 whitespace-normal sm:max-w-md">
                                    <p className="text-sm font-medium">
                                        {comment.user.name}
                                        {comment.hidden ? (
                                            <Badge variant="outline" className="ml-2 rounded-full text-[10px]">
                                                Hidden
                                            </Badge>
                                        ): null}
                                    </p>
                                    <p className="mt-1 line-clamp-3 text-muted-foreground">{comment.body}</p>
                                    <Link href={`/article/${comment.article.slug}#comments`} className="mt-1
                                    block text-xs text-primary md:hidden">
                                    {comment.article.title}
                                    </Link>
                                </TableCell>
                                <TableCell className="hidden max-w-56 whitespace-normal md:table-cell">
                                    <Link href={`/article/${comment.article.slug}#comments`} className="line-clamp-2 text-sm hover:text-primary">
                                        {comment.article.title}
                                    </Link>
                                </TableCell>
                                <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                                    {formatDistanceToNow(comment.createdAt, { addSuffix: true})}
                                </TableCell>
                                <TableCell className="pr-4">
                                    <CommentModeration id={comment.id} hidden={comment.hidden} />
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </Card>
        </div>
    )
}