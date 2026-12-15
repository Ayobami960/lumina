"use client";

import { Link2, Mail, Share2 } from "lucide-react";
import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const noop = () => () => {};

export function ShareBar({ url, title}: { url: string; title: string}) {
    const canShare = useSyncExternalStore(noop, () => typeof navigator.share === "function", () => false);
    const encoded = encodeURIComponent(url);
    const text = encodeURIComponent(title);
    const targets = [
        { label: "Share on X", href: `https://x.com/intent/post?url=${encoded}&text=${text}`, 
            mark: "X"},
        { label: "Share on LinkedIn", href: `https://www.linkedIn.com/sharing/share-offsite/?url=${encoded}`, mark: "in"},
        { label: "Share on Facebook", href: `https//www.facebook.com/sharer/sharer.php?u=${encoded}`, mark: "f"},
    ];


    async function copy () {
        try {
            await navigator.clipboard.writeText(url);
            toast.success("Link copied");
        } catch {
            toast.error("Could not copy the link")
        }
    }


    return (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Share this story">
            {canShare ? (
                <Button type="button" variant="outline" size="sm" className="rounded-full"
                onClick={() => navigator.share({ title, url}).catch(() => {})}>
                    <Share2/>
                    Share
                </Button>
            ) : null}
            {targets.map((target) => (
                <Button key={target.label}  variant="outline" size="icon-sm" className="rounded-full font-semibold">
                    <a href={target.href} target="_black" rel="noreferrer noopener" aria-label={target.label} title={target.label}>
                        {target.mark}
                    </a>
                </Button>
            ))}
            <Button variant="outline" size="icon-sm" className="rounded-full">
                <a href={`mailto:?subject=${text}&body=${encoded}`} aria-label="Share by email"
                title="Share by email">
                    <Mail/>
                </a>
            </Button>
            <Button type="button" variant="outline" size="icon-sm" className="rounded-full"
            onClick={copy} aria-label="Copy link">
                <Link2/>
            </Button>
        </div>
    )
}