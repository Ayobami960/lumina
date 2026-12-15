"use client";

import { Loader2, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { ResourceHit, ResourceSource } from "@/lib/resource-sources";

const sources: { id: ResourceSource; label: string }[] = [
    { id: "unsplash", label: "Unsplash" },
    { id: "pexels", label: "Pexels" },
    { id: "pixabay", label: "Pixabay" },
    { id: "giphy", label: "Giphy" },
    { id: "freesound", label: "Freesound" },
    { id: "youtube", label: "YouTube" },
];

export function ResourceSearch({ onPick }: { onPick: (hit: ResourceHit) => void }) {
    const [source, setSource] = useState<ResourceSource>("unsplash");
    const [query, setQuery] = useState("");
    const [hits, setHits] = useState<ResourceHit[]>([]);
    const [busy, setBusy] = useState(false);

    async function search() {
        if (query.trim().length < 2) {
            toast.error("Type at least 2 characters");
            return;
        }

        setBusy(true);
        try {
            const response = await fetch(
                `/api/resources?source=${encodeURIComponent(source)}&q=${encodeURIComponent(query.trim())}`,
            );
            const payload = (await response.json()) as ResourceHit[] | { error?: string };

            if (!response.ok || !Array.isArray(payload)) {
                toast.error(!Array.isArray(payload) && payload.error ? payload.error : "No results");
                setHits([]);
                return;
            }

            if (!payload.length) toast.message("Nothing found. Try another word.");
            setHits(payload);
        } catch {
            toast.error("The library did not respond");
        } finally {
            setBusy(false);
        }
    }

    return (
        <Card className="rounded-2xl">
            <CardHeader>
                <CardTitle className="text-base font-semibold">Libraries</CardTitle>
                <CardDescription>Search a media library and add a result to the story.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Library source">
                    {sources.map((item) => (
                        <Button
                            key={item.id}
                            type="button"
                            size="xs"
                            variant={source === item.id ? "default" : "outline"}
                            aria-pressed={source === item.id}
                            className="rounded-full"
                            onClick={() => {
                                setSource(item.id);
                                setHits([]);
                            }}
                        >
                            {item.label}
                        </Button>
                    ))}
                </div>

                <div role="search" className="flex gap-2">
                    <label className="sr-only" htmlFor="library-q">
                        Search libraries
                    </label>
                    <Input
                        id="library-q"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key !== "Enter") return;
                            event.preventDefault();
                            void search();
                        }}
                        placeholder="desk, city, piano"
                    />
                    <Button
                        type="button"
                        size="icon"
                        onClick={() => void search()}
                        isDisabled={busy}
                        aria-label="Search library"
                    >
                        {busy ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
                    </Button>
                </div>

                {hits.length ? (
                    <ul className="grid grid-cols-2 gap-2">
                        {hits.map((hit) => (
                            <li key={`${hit.source}-${hit.id}`}>
                                <button
                                type="button"
                                className="block w-full overflow-hidden rounded-lg text-left
                                transition hover:border-primary focus-visible:ring-3
                                focus-visible:ring-ring/50 focus-visible:outline-none"
                                onClick={() => {
                                    onPick(hit)
                                    if (hit.download) {
                                        void fetch("/api/resources/track", {
                                            method: "POST",
                                            headers: {"Content-Type": "application/json"},
                                            body: JSON.stringify({ download: hit.download})
                                        });
                                    }
                                }}
                                >
                                    {hit.preview ? (
                                        <img src={hit.preview} alt="" className="aspect-video w-full object-cover"/>
                                    ) : (
                                        <span className="block aspect-video bg-muted"/>
                                    )}
                                    <span className="block px-2 py-1.5">
                                        <span className="line-clamp-1 text-xs">{hit.title}</span>
                                        <span className="mt-0.5 block truncate text-[11px] text-primary">{hit.author}</span>
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                ) : null}
            </CardContent>
        </Card>
    );
}