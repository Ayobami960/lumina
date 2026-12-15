"use client";

import { Check } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { subscribe } from "@/lib/actions";
import { Input } from "./ui/input";
import { Button } from "./ui/button";


export function NewsletterForm({ 
    source = "footer", 
    id = "newsletter-email"
}: { 
    source?: string; 
    id?:string
}){
    const [email, setEmail] = useState("");
    const [done, setDone] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    function submit(event: React.SubmitEvent<HTMLElement>){
        event.preventDefault();
        startTransition(async () => {
            const result = await subscribe({ email, source });
            if (!result.ok || !result.data) {
                toast.error(result.ok ? "Could not subscribe" : result.error);
                return;
            }
            setDone(result.data.message);
            setEmail("");
        });
    }

    if (done) {
        return (
            <p className="mx-auto mt-6 flex w-full max-w-md items-center justify-center gap-2
            rounded-xl border bg-card px-4 py-3 text-sm" role="status">
                <Check className="size-4 text-primary"/>
                {done}
            </p>
        );
    }
    return (
        <form onSubmit={submit} className="mx-auto mt-6 w-full max-w-md text-left">
            <label htmlFor={id} className="text-xs text-muted-foreground"> 
                Email
            </label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <Input id={id} type="email" required  value={email} onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com" autoComplete="email" className="h-10 flex-1 bg-card"/>
                <Button type="submit" size="lg" className="h-10 px-4" isDisabled={pending}>
                    {pending ? "Subscribing.." : "Subscribe"}
                </Button>
            </div>
        </form>
    )
}

 