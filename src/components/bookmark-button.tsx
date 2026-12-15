"use client";

import { useMutation } from "@tanstack/react-query";
import { Bookmark } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { toggleBookmark } from "@/lib/actions";


export function BookmarkButton({
    articleId,
    slug,
    saved,
    signedIn,
}: {
    articleId: string;
    slug: string;
    saved: boolean;
    signedIn: boolean;
}) {
    const router = useRouter();
    const [on, setOn] = useState(saved);
    // The server can send a new answer (after signing in, or a refresh): time it.
    const [synced, setSynced] = useState(saved);
    if (synced !== saved){
        setSynced(saved);
        setOn(saved);
    }

    const mutation = useMutation({
        mutationFn: async () => {
            const result = await toggleBookmark(articleId);
            if (!result.ok || !result.data) throw new Error(result.ok ? "Could not save" : result.error);
            return result.data;
        },
        onSuccess: (data) => {
            setOn(data.saved);
            toast.success(data.saved ? "Saved to your desk" : "Removed from your desk");
            router.refresh();
        },
        onError: (error: Error) => toast.error(error.message),
    });

    if (!signedIn) {
        return (
            <Button variant="outline" size="sm">
                <Link href={`/login?next=/article/${slug}`}>Save</Link>
            </Button>
        );
    }

    return (
        <Button type="button" variant={on ? "default" : "outline"} size="sm" onClick={() => 
            mutation.mutate()} isDisabled={mutation.isPending}>
                <Bookmark/>
                {on ? "Saved" : "Save"}
        </Button>
    )
}