import { format } from "date-fns";
import {Suspense} from "react";
import {BanButton, RoleSelect } from "@/components/admin-controls";
import { DeskHeading } from "@/components/desk-heading";
import { PageSkeleton} from "@/components/page-skeleton";
import {Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge} from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "@/components/ui/table";
import { requireRole} from "@/lib/auth-guards";
import { getUsers} from "@/lib/queries";

export default function UsersPage() {
    return (
        <Suspense fallback={<PageSkeleton/>}>
            <Users/>
        </Suspense>
    );
}

async function Users() {
    const admin = await requireRole(["ADMIN"]);
    const users = await getUsers();

    return(
        <div className="space-y-8">
            <DeskHeading title="Users" description="Change a role or close an account. Banned
            people cannot sign in."/>
            <Card className="rounded-2xl py-0">
                <Table>
                    <TableHeader>
                            <TableHead isRowHeader className="pl-4">Person</TableHead>
                            <TableHead>Role</TableHead>
                            <TableHead className="hidden md:table-cell">Joined</TableHead>
                            <TableHead className="pr-4 text-right">Access</TableHead>
                    </TableHeader>
                    <TableBody>
                        {users.map((user) => {
                            const self = user.id === admin.id;
                            return(
                                <TableRow key={user.id}>
                                    <TableCell className="pl-4">
                                      <div className="flex items-center gap-3">
                                        <Avatar className="size-9">
                                            {user.image ? <AvatarImage src={user.image} alt=""/> : null}
                                            <AvatarFallback className="text-xs font-semibold">
                                                {user.name.slice(0,1).toUpperCase()}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="min-w-0">
                                            <p className="flex items-center gap-2 font-medium">
                                                <span className="truncate"> 
                                                    {user.name}
                                                </span>
                                                {self ? <Badge variant="outline">You</Badge>: null}
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                                        </div>
                                      </div>
                                    </TableCell>
                                    <TableCell>
                                        <RoleSelect userId={user.id} role={user.role} self={self}/>
                                    </TableCell>
                                    <TableCell className="hidden text-muted-foreground md:table-cell">
                                        {format(user.createdAt, "MMM d, yyyy")}
                                    </TableCell>
                                    <TableCell className="pr-4">
                                        <div className="flex items-center justify-end gap-2">
                                            {user.banned ? <Badge variant="destructive">Banned</Badge> : null}
                                            <BanButton userId={user.id} name={user.name} banned={user.banned} self={self}/>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </Card>
        </div>
    )
}