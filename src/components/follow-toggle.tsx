"use client";


import { useMutation } from "@tanstack/react-query";
import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { toggleFollow } from "@/lib/actions";



export function FollowToggle({
    kind,
    targetId,
    label,
    following,
    signedIn,
    size = "default",
}: {
    kind: "CATEGORY" | "AUTHOR";
    targetId: string;
    label: string;
    following: boolean;
    signedIn: boolean;
    size?: "sm" | "default";
}) {

    const pathname = usePathname();
    const [on, setOn] = useState(following);
    // The server can send a new answer (after signing in, or a refresh): take it.
    const [synced, setSynced] = useState(following);
    if (synced !== following) {
        setSynced(following);
        setOn(following);
    }
    const mutation = useMutation({
        mutationFn: async () => {
            const result = await toggleFollow(kind, targetId);
            if (!result.ok || !result.data) throw new Error(result.ok ? "Could not follow" : result.error);
            return result.data;
        },
        onSuccess: (data) => {
            setOn(data.following);
            toast.success(data.following ? `Following ${label}. New stories will show up in your notifications.` : `Unfollowed ${label}`);
        },
        onError: (error: Error) => toast.error(error.message),
    });
    if (!signedIn) {
        return (
            <Button variant="outline" size={size} className="rounded-full">
                <Link href={`/login?next=${encodeURIComponent(pathname)}`}>
                    <Plus />
                    Follow
                </Link>
            </Button>
        );
    }

    return (
        <Button
            type="button"
            variant={on ? "secondary" : "default"}
            size={size}
            className="rounded-2xl"
            aria-pressed={on}
            aria-label={on ? `Unfollow ${label}` : `Follow ${label}`}
            isDisabled={mutation.isPending}
            onClick={() => mutation.mutate()}
        >
            {on ? <Check/> : <Plus/>}
            {on ? "Following" : "Follow"}

        </Button>
    );
}