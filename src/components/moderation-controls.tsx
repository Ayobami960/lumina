"use client";

import { Eye, EyeOff, Send, Trash, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
    AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

import { deleteComment, sendDigest, setCommentHidden } from "@/lib/actions";

export function CommentModeration({ id, hidden }: { id: string; hidden: boolean }) {
    const router = useRouter();
    const [pending, startTransition] = useTransition();

    const run = (work: () => Promise<{ ok: boolean; error?: string }>, done: string) =>
        startTransition(async () => {
            const result = await work();
            if (!result.ok) toast.error(result.error ?? "Something went wrong");
            else toast.success(done);
            router.refresh();
        });

    return (
        <div className="flex justify-end gap-1">
            <Button
                type="button"
                variant="ghost"
                size="sm"
                isDisabled={pending}
                onClick={() => run(() => setCommentHidden(id, !hidden), hidden ? "Comment restored" : "Comment hidden")}
            >
                {hidden ? <Eye /> : <EyeOff />}
                {hidden ? "Show" : "Hide"}
            </Button>
            <AlertDialog>
                <AlertDialogTrigger>
                    <Button type="button" variant="ghost" size="icon-sm" className="text-destructive"
                        aria-label="Delete comment" isDisabled={pending}>
                        <Trash2 />
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogCancel>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete this commit?</AlertDialogTitle>
                        <AlertDialogDescription>
                            It is removed for everyone. hide it instead if you might
                            want it back
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Keep</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={() => run(() => deleteComment(id), "Comment deleted")}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogCancel>
            </AlertDialog>
        </div>
    )
}

export function SendDigestButton({ ready, active}: { ready: boolean; active: number }) {
     const [pending, startTransition] = useTransition();
     return (
        <AlertDialog>
                <AlertDialogTrigger>
                    <Button type="button"  isDisabled={pending || !active} title={ready ? undefined : "Add RESEND_API_KEY and EMAIL_FROM to send"}>
                        <Send />
                        {pending ? "Sending." : "Send weekly digest"}
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogCancel>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Send the weekly digest?</AlertDialogTitle>
                        <AlertDialogDescription>
                          The five most-read stories from the last 7 days go to {active} {active === 1 
                          ? "subscriber" : "subscribers"}. This cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Not yet</AlertDialogCancel>
                        <AlertDialogAction 
                            onClick={() =>
                                startTransition(async () => {
                                    const result = await sendDigest();
                                    if (!result.ok || !result.data) toast.error(result.ok ? "Could not send" : result.error);
                                    else toast.success(`Sent ${result.data.stories} stories to ${result.data.sent}subscribers`)
                                })
                            }
                        >
                            Send now
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogCancel>
            </AlertDialog>
     )
}