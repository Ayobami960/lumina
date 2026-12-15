"use client";

import { X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "cn";
import { AskIcon, ChatDesk } from "@/components/chat-desk";

const TEASER_KEY = "lumina:chat-teaser";

export function SiteChat() {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const [shown, setShown] = useState(false);
    const [teaser, setTeaser] = useState(false);
    const closeTimer = useRef<number | null>(null)
    const pageSlug = /^\/article\/([a-z0-9-]*)/.exec(pathname)?.[1];

    useEffect(() => {
        const show = window.setTimeout(() => {
            if (sessionStorage.getItem(TEASER_KEY)) return;
            sessionStorage.setItem(TEASER_KEY, "1"),
                setTeaser(true);
        }, 9000);
        return () => {
            window.clearTimeout(show);
            if (closeTimer.current) window.clearTimeout(closeTimer.current);
        };
    }, [])

    useEffect(() => {
        if (!teaser) return;
        const hide = window.setTimeout(() => setTeaser(false), 9000);
        return () => window.clearTimeout(hide);
    }, [teaser]);

    useEffect(() => {
        if (!shown) return;
        function onKey(event: KeyboardEvent) {
            if (event.key !== "Escape") return;
            setOpen(false);
            closeTimer.current = window.setTimeout(() => setShown(false), 260);
        }
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    },[shown]);

    if (pathname === "/chat") return null;

    function openChat () {
        if (closeTimer.current) window.clearTimeout(closeTimer.current);
        setTeaser(false);
        setShown(true);
        requestAnimationFrame(() => 
            requestAnimationFrame(() => {
                setOpen(true);
                if (window.matchMedia("(min-width: 640px)").matches) document.getElementById(
                    "site-chat")?.focus();
            }),
        );
    }

    function close () {
        setOpen(false);
        closeTimer.current = window.setTimeout(() => setShown(false), 260);
    }

    return (
        <div className="fixed right-3 bottom-3 z-40 flex flex-col items-end sm:right-6
        sm:bottom-6">
            {shown ? (
                <section
                role="dialog"
                aria-label="Ask Lumina"
                className={cn(
                    `flex origin-bottom-right flex-col overflow-hidden border bg-card
                    shadow-[0_40px_100px_-30px_rgba(12,10,8,0.55)] max-sm:fixed max-sm:inset-2
                    max-sm:rounded-[1.5rem] sm:mb-4 sm:h-[min(40rem,calc(100svh-8rem))] sm:w-100
                    sm:rounded-[1.75rem]`,
                    "motion-safe:transition  motion-safe:duration-500 motion-safe:ease-out-expo",
                    open ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-4 scale-[0.96] opacity-0 motion-safe:duration-200" 
                )}
                >
                    <ChatDesk
                    variant="widget"
                    pageSlug={pageSlug}
                    onClose={close}
                    />
                </section>
            ) : null}

            {teaser && !shown ? (
                <div className="relative mb-3 max-w-64 rounded-2xl rounded-br-md border bg-card py-3
                pr-9 pl-4 text-sm shadow-xl motion-safe:animate-in motion-safe:fade-in
                motion-safe:slide-in-from-bottom-2 motion-safe:duration-500">
                    <button type="button" onClick={openChat} className="text-left">
                        <span className="block font-semibold">Not sure what to read?</span>
                        <span className="mt-0.5 block text-muted-foreground">{pageSlug ? "I can summarize this story in seconds." : 
                        "Ask me. I've read every story on Lumina."} </span>
                    </button>
                    <button type="button" onClick={() => setTeaser(false)} aria-label="Dismiss"
                        className="absolute top-2 right-2 grid-2 size-6 place-items-center rounded-full text-muted-foreground
                        hover:bg-muted hover:text-foreground">
                            <X className="size-3.5"/>
                    </button>
                </div>
            ) : null}

            <button
                type="button"
                aria-expanded={open}
                aria-haspopup="dialog"
                aria-label={open ? "Close chat" : "Ask Lumina"}
                onClick={() => (open ? close() : openChat())}
                className={cn(
                    `group relative isolate flex items-center rounded-full bg-neutral-950 p-1.5
                    text-white shadow-[0_20px_44px_-16px_rgba(20,12,6,0.7)] ring-1 ring-white/10
                    transition duration-500 ease-out-expo hover:-translate-y-0.5
                    hover:shadow-[0_26px_60px_-18px_rgba(197,107,61,0.65)] focus-visible:ring-3
                    focus-visible:ring-primary/50 focus-visible:outline-none dark:ring-white/20`,
                    open && "max-sm:hidden",
                )}
            >
                <span
                aria-hidden
                className={cn(
                    `absolute -inset-1 -z-10 rounded-full bg-[conic-gradient(from_0deg,#f2a877,#c06b3d,#542e4a,#2a877)] opacity-0 blur-lg
                    transition-opacity duration-700 group-hover:opacity-70
                    motion-safe:animate-[spin_6s_linear_infinite]`,
                )}/>

                <span 
                className={cn(
                    "grid grid-cols-[0fr] transition-[grid-template-columns] duration-500 ease-out-expo",
                    !open && "group-hover:grid-cols-[1fr] group-focus-within:grid-cols-[1fr]",
                )}>
                    <span className="overflow-hidden">
                        <span className={cn(
                            "block translate-x-3 pr-3 pl-4 text-left whitespace-nowrap opacity-0 transition duration-500 ease-out-expo",
                            !open && "group-hover:translate-x-0 group-hover:opacity-100 group-hover:delay-75 group-focus-visible:translate-x-0 group-focus-visible:opacity-100",
                        )}>

                            <span className="block text-sm leading-tight font-semibold">Ask Lumina</span>
                            <span className="block text-[11px] text-white/60">{pageSlug ? "Summarize this story": "Your reading assistant"}</span>

                        </span>
                    </span>
                </span>
                <span className="relative grid size-12 place-items-center rounded-full
                bg-[radial-gradient(circle_at_32%_26%,#ffd9bb_0%,#ec9a66_42%,#b4592e_100%)] text-neutral-950
                shadow-[inset_0_1px_0_rgba(255,255,255,0.55), inset_0_-8px_14px_rgba(96,34,10,0.35)]">
                    {!open ? <span aria-hidden className="absolute inset-0 rounded-full ring-2
                    ring-[#f2a877]/70 group-hover:hidden
                    motion-safe:animate-[ping_3s_cubic-bezier(0,0,0,2,1)_infinite]"/> : null}
                    <AskIcon className={cn("size-6.5 transition duration-500 ease-out-expo group-hover:scale-110",
                        open ? "scale-50 rotate-45 opacity-0" : "opacity-100" )}/>
                        <X className={cn("absolute size-5 transition duration-500 ease-out-expo", open ?
                            "rotate-0 opacity-100" : "-rotate-90 opacity-0"
                        )}/>
                </span>
            </button>
        </div>
    )
}
