import { format } from "date-fns";
import { Suspense } from "react";
import { Download } from "lucide-react";
import { DeskHeading } from "@/components/desk-heading";
import { SendDigestButton } from "@/components/moderation-controls";
import { PageSkeleton } from "@/components/page-skeleton";
import { Badge } from "@/components/ui/badge";
import {Button} from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/auth-guards";
import { emailReady } from "@/lib/email";
import { prisma } from "@/lib/prisma";




export default function SubscribersPage() {
    return (
        <Suspense fallback={<PageSkeleton/>}>
            <Subscribers/>
        </Suspense>
    );
}

async function Subscribers() {
   await requireRole(["ADMIN"]);
   const rows = await prisma.subscriber.findMany({ orderBy: { createdAt: "desc"}, take: 200});
   const active = rows.filter((row) => !row.unsubscribedAt).length;
   const ready = emailReady();

    return (
        <div className="space-y-8">
            <DeskHeading
                title="Newsletter"
                description={`${active} active ${active === 1 ? "subscriber" : "subscribers"}, 
                    ${rows.length - active} unsubscribed.`}
                action={
                    <div
                    className="flex flex-wrap gap-2"
                    >
                        <Button variant="outline">
                            <a href="/api/admin/subscribers" download className="flex items-center gap-2 ">
                                <Download/>
                                Export CSV
                            </a>
                        </Button>
                        <SendDigestButton ready={ready} active={active}/>
                    </div>
                }
            />

            {ready ? null : (
                <p className="rounded-2xl border border-dashed p-4 text-muted-foreground">
                    Email is off. Add <code className="font-mono text-foreground">RESEND_API_KEY</code>
                    and <code className="font-mono text-foreground">EMAIL_FROM</code> to <code className="font-mono text-foreground">.env</code>
                    to send the digest and welcome emails. Sign-ups will save.
                </p>
            )}
            <Card className="rounded-2xl py-8">
                <Table>
                    <TableHeader>
                            <TableHead isRowHeader className="pl-4">Email</TableHead>
                            <TableHead className="hidden sm:table-cell">Source</TableHead>
                            <TableHead className="hidden md:table-cell">Joined</TableHead>
                            <TableHead className="pr-4 text-right">Status</TableHead>
                    </TableHeader>
                    <TableBody>
                        {rows.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                                    No subscribers yet. The footer form and /newsletter collect then.
                                </TableCell>
                            </TableRow>
                        ): null}
                        {rows.map((row) => (
                            <TableRow key={row.id}>
                                <TableCell className="pl-4 font-medium">{row.email}</TableCell>
                                <TableCell className="hidden text-muted-foreground sm:table-cell">
                                    {row.source}
                                </TableCell>
                                <TableCell>
                                    {format(row.createdAt, "MMM d, yyyy")}
                                </TableCell>
                                <TableCell className="pr-4 text-right">
                                    <Badge variant="outline" className={row.unsubscribedAt ? 
                                    "rounded-full text-muted-foreground" : "rounded-full text-poster"}>
                                    {row.unsubscribedAt ? "Unsubscribed" : "Active"}
                                </Badge>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>

                </Table>
            </Card>
        </div>
    )
}


