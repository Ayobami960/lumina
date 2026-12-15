"use client";


import { Button } from "@/components/ui/button";

export default function Error({ reset }: { error: Error &  { digest?: string}; reset: () => void}) {
    return (
        <div className="mx-auto max-w-lg px-5 py-24 text-center">
            <h1 className="font-serif text-4xl tracking-tight">Something went wrong</h1>
            <p className="mt-3 text-muted-foreground">
                The page could not be loaded. You can try it again.
            </p>
            <Button type="button" className="mt-8" onClick={() => reset()}>
                Try again
            </Button>
        </div>
    )
}