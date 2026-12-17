"use client";


import { useRouter} from "next/navigation";
import { useTransition } from "react";
import  {toast} from "sonner";
import {AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
    AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import { setArticleStatus, setUserBanned, updateUserRole} from "@/lib/actions"
import type { RoleName } from "@/types"; 

export function RoleSelect({ userId, role, self }: {userId: string; role: RoleName; self?: boolean}){
    const router = useRouter();
    const [pending, startTransition] = useTransition();
    return (
        <Select
            value={role}
            isDisabled={pending || self}
            onSelectionChange={(next) => 
                startTransition((async () => {
                    const result = await updateUserRole(userId, next as RoleName);
                    if (!result.ok) toast.error(result.error);
                    else toast.success("Role updated");
                    router.refresh();
                }))
            }
        >
            <SelectTrigger size="sm" className="w-20" aria-label="Role">
                <SelectValue/>
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="USER">Reader</SelectItem>
                <SelectItem value="WRITER">Writer</SelectItem>
                <SelectItem value="ADMIN">Admin</SelectItem>
            </SelectContent>

        </Select>
    )
}

export function BanButton({ userId, name, banned, self}: { userId: string; name: string; banned: boolean; self?: boolean}){
    const router = useRouter();
    const [pending, startTransition] = useTransition();

    function apply () {
        startTransition(async () => {
            const result = await setUserBanned(userId, !banned);
            if (!result.ok) toast.error(result.error);
            else toast.success(banned ? "Account restored" : "Account banned");
            router.refresh();
        });
    }

    if (banned) {
        return (
            <Button type="button" variant="outline" size="sm" isDisabled={pending} onClick={apply}>
                Unban
            </Button>
        );
    }

    return (
        <AlertDialog>
            <AlertDialogTrigger>
                <Button type="button">
                    Ban
                </Button>
            </AlertDialogTrigger>
            <AlertDialogCancel>
                <AlertDialogHeader>
                    <AlertDialogTitle>Ban {name}?</AlertDialogTitle>
                    <AlertDialogDescription>
                        They are signed out and cannot sign in again until you
                        unban them. Their stories stay on the site
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction variant="destructive">Ban account</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogCancel>
        </AlertDialog>
    )
}

export function ModerationButton({ id, status} : { id: string; status: string}){
     const router = useRouter();
    const [pending, startTransition] = useTransition();
    const live = status === "PUBLISHED";
    return (
        <Button
            size="sm"
            variant={live ? "outline" : "default"}
            isDisabled={pending}
            onClick={() =>
                startTransition(async () => {
                    const result = await setArticleStatus(id, live? "DRAFT" : "PUBLISHED");
                    if (!result.ok) toast.error(result.error);
                    else toast.success(live ? "Moves back to drafts" : "Published");
                    router.refresh();
                })
            }
        >
            {live ? "Upublish" : "Publish"}
        </Button>
    );
}