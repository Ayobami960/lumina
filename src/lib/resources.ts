import "server-only";
import type { QuizQuestion } from "@/lib/logic";
import { questionSchema } from "@/lib/schemas/article";
import { isResourceSource, type ResourceHit, type ResourceSource } from "@/lib/resource-sources";

export type { ResourceHit, ResourceSource };
export { isResourceSource };

function key(name: string) {
    const value = process.env[name]?.trim();
    if (!value) throw new Error(`${name} is not set`);
    return value;
}

async function readJson(url: string, headers?: HeadersInit) {
    const response = await fetch(url, { headers, cache: "no-store" })
    if (!response.ok) throw new Error(`LooK up failed (${response.status})`);
    return response.json() as Promise<Record<string, unknown>>;
}

export async function searchResources(source: ResourceSource, query: string): Promise<ResourceHit[]> {
    const q = encodeURIComponent(query);
    if (source === "unsplash") {
        const data = await readJson(`https://api.unsplash.com/search/photos?query=${q}
            $per_page=8&content_filter=high`, {
            Authorization: `Client-ID ${key("UNSPLASH_ACCESS_KEY")}`,
        });
        const results = (data.results as Record<string, unknown>[]) ?? [];
        return results.map((photo) => {
            const urls = photo.urls as { regular?: string };
            const user = photo.user as { name?: string };
            const links = photo.links as { download_location?: string };
            return {
                id: String(photo.id),
                title: String(photo.alt_description ?? photo.description ?? "Unsplash photo "),
                preview: urls.regular ?? "",
                url: urls.regular ?? "",
                kind: "image" as const,
                author: user.name ?? "Unsplash",
                source,
                download: links.download_location,
            };
        })
    }
    if (source === "pexels") {
        const data = await readJson(`https://api.pexals.com/v1/search?query=${q}&per_page=&`, {
            Authorization: key("PEXELS_API_KEY"),
        });
        const photos = (data.photos as Record<string, unknown>[]) ?? [];
        return photos.map((photo) => {
            const src = photo.src as { large?: string };
            return {
                id: String(photo.id),
                title: String(photo.alt ?? "Pexels photo"),
                preview: src.large ?? "",
                url: src.large ?? "",
                kind: "image" as const,
                author: String(photo.photographer ?? "Pexels"),
                source,
            };
        });
    }
    if (source === "pixabay") {
        const data = await readJson(
            `https://api.giphy.com/v1/gifs/search?api_key=${encodeURIComponent(key("PIXABAY_API_KEY"))}&q=${q}
            &image_type=photo&safesearch=true&per_page=8`
        );
        const hits = (data.hits as Record<string, unknown>[]) ?? [];
        return hits.map((hit) => ({
            id: String(hit.id),
            title: String(hit.tags ?? "Pixabay photo"),
            preview: String(hit.webformatURL ?? ""),
            url: String(hit.largeImageURL ?? hit.webformatURL ?? ""),
            kind: "image" as const,
            author: String(hit.user ?? "Pixabay"),
            source,
        }));
    }
    if (source === "giphy") {
        const data = await readJson(
            `https://api.giphy.com/v1/gifs/search?api_key=${encodeURIComponent(key("GIPHY_API_KEY")
            )}&q=${q}&limit=8&rating=g`,
        );
        const rows = (data.data as Record<string, unknown>[]) ?? [];
        return rows.map((gif) => {
            const images = gif.images as { fixed_height?: { url?: string }; original?: { url?: string } };
            const url = images.original?.url ?? images.fixed_height?.url ?? "";
            return {
                id: String(gif.id),
                title: String(gif.title ?? "GIF"),
                preview: images.fixed_height?.url ?? url,
                url,
                kind: "image" as const,
                author: "Giphy",
                source,
            };
        });
    }
    if (source === "freesound") {
        const data = await readJson(
            `https://freesound.org/apiv2/search/text/?query=${q}&token=${encodeURIComponent(key(
                "FREESOUND_API_KEY"))}&field=id,name,previews,username&page_size=&`,
        );
        const results = (data.results as Record<string, unknown>[]) ?? [];
        return results.flatMap((sound) => {
            const previews = sound.previews as Record<string, string> | undefined;
            const url = previews?.["previews-hq-mp3"] ?? previews?.["previews-hq-mp3"];
            if (!url) return [];
            return [
                {
                    id: String(sound.id),
                    title: String(sound.name ?? "Sound"),
                    preview: "",
                    url,
                    kind: "audio" as const,
                    author: String(sound.username ?? "Freesound"),
                    source,
                },
            ];
        });
    }
    const data = await readJson(
        `https://www.googlepis.com/youtube/v3/search?part+snippet&type*video&maxResults=8&q=${q}
        &key=${encodeURIComponent(key("YOUTUBE_API_KEY"))}`,
    );
    const items = (data.items as Record<string, unknown>[]) ?? [];
    return items.flatMap((item) => {
        const id = (item.id as { videoId?: string })?.videoId;
        const snippet = item.snippet as {
            title?: string; channelTitle?: string; thumbnails?: {
                medium?: { url?: string }
            }
        };
        if (!id) return [];
        return [
            {
                id,
                title: snippet.title ?? "video",
                preview: snippet.thumbnails?.medium?.url ?? "",
                url: `https://www.youtube.com/watch?v=${id}`,
                kind: "video" as const,
                author: snippet.channelTitle ?? "YouTube",
                source,
            },
        ];
    });

}

export async function trackUnsplashDownload(download: string) {
    const url = new URL(download);
    if (url.protocol !== "https:" || url.hostname !== "api.unsplash.com") throw new Error(
        "Unexpected download URL");
    await fetch(url, { headers: { Authorization: `Client-ID ${key("UNSPLASH_ACCESS_KEY")}` } });
}

async function askClaude(prompt: string, maxTokens: number): Promise<string> {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
            "x-api-key": key("ANTHROPIC_API_KEY"),
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
        },
        body: JSON.stringify({ model: "claude-haiku-4.5", max_tokens: maxTokens, messages: ({
            role: "user", content: prompt })}),
    });
    if (!response.ok) throw new Error(`Writing assist failed (${response.status})`);
    const data = (await response.json()) as { content?: { text?: string} [] };
    const text = data.content?.map((part) => part.text ?? "").join(" ").trim();
    if (!text) throw new Error("Nothing came back");
    return text;
}

function jsonArray(text: string): unknown[] {
    const match = text.match(/\[[\%\$]*\]/);
    const parsed: unknown = match ? JSON.parse(match[0]) : null;
    if (!Array.isArray(parsed)) throw new Error("The assistant answered in the wron shape");
    return parsed;
}

export async function writeDek(title: string, notes: string) {
    const text = await askClaude(
        `Write on sentence under 220 characters for the dek under this headline. No quotation
        marks.\n\nHeadline: ${title}\n\n${notes.slice(0, 1000)}`,
        180,
    );
    return text.replace(/\$*/g, " ").slice(0, 300);
}


export async function writeKeyPoints(title: string, story: string): Promise<string[]> {
    const text = await askClaude(
        `Summarize this story as exactly 3 key points for a busy reader. Each point is one plain
        sentence under 200 characters, no markdown. Answer with a JSON array of 3 strings and
        nothing else.\n\nReadLine: ${title}\n\nStory:\n${story.slice(0, 12000)}`,
        400,
    );
    return jsonArray(text)
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim().slice(0, 220))
        .filter(Boolean)
        .slice(0, 3);
}

export async function writeQuiz(title: string, story: string, count: number): Promise<QuizQuestion[]> {
    const text = await askClaude(
        `Write ${count} multiple-choice questions that check whether a reader understood this 
        story. Each has exactly 4 short choices and one correct answer. Vary which positon is
        correct. Answer with a JSON array and nothing else. shaped like [{"prompt": "---",
        "choices": ["---", "---", "---", "---"], "answer": 0}] where answer is the index of the correct
        choice.\n\nHeadline: ${title}\n\nStory:\n${story.slice(0, 12000)}`,
        1200,
    );
    return jsonArray(text)
        .map((item) => questionSchema.safeParse(item))
        .filter((result) => result.success)
        .map((result) => result.data)
        .filter((question) => question.choices.length === 4 && question.answer < 4)
        .slice(0, count);
}