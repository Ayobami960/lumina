import { Suspense } from "react";
import { ChatDesk } from "@/components/chat-desk";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
    title: "Chat",
    description: "Ask Lumina about stories, section, and where to start reading",
    path: "/chat",
})

type Search = Promise<{ thread?: string; ask?: string}>;

export default function ChatPage({ searchParams }: { searchParams: Search }) {
    return (
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:max-w-7xl lg:py-10">
            <header>
                <p className="text-sm font-medium text-primary">Reader assistant</p>
                <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Ask Lumina</h1>
                <p className="mt-2 mb-5 max-w-2xl text-sm text-muted-foreground">
                    Ask for a topic or a place to start.
                    Your chats ar saved on this device, or to your account when you are signed
                    in.
                </p>
            </header>
            <Suspense fallback={<div className="h-[min(46rem,calc(100svh-9rem))] min-h-120
            animate-pulse rounded-3xl border bg-card"/>}>
                <ChatThread searchParams={searchParams}/>
            </Suspense>
        </div>
    )
}

async function ChatThread({ searchParams}: { searchParams: Search }) {
    const { thread, ask } = await searchParams;
    return (
        <ChatDesk variant="page" initialThreadId={thread} initialPrompt={ask?.slice(0, 300)}/>
    )
}