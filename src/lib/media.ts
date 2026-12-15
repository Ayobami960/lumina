import "server-only";
import { del } from "@vercel/blob";
import type { MediaKind } from "@prisma/client";


export const mediaTypes: Record<string, MediaKind> = {
    "image/jpeg": "IMAGE",
    "image/png": "IMAGE",
    "image/gif": "IMAGE",
    "audio/mpeg": "AUDIO",
    "audio/mp4": "AUDIO",
    "audio/wav": "AUDIO",
    "audio/webm": "AUDIO",
    "video/mp4": "VIDEO",
    "video/webm": "VIDEO",
};

export const mediaLimit = 50 * 1024 * 1024;

export function blobUrl(value: string): URL | null {
    try{
        const url = new URL(value);
        if (url.protocol !== "https:" || !url.hostname.endsWith(".public.blob.vercel-storage.com"
        )) return null;
        return url;
    } catch {
        return null;
    }
}


export function blobInFolder(value: string, pathname: string, folder: string): URL | null {
    const url = blobUrl(value);
    if (!url || !pathname.startsWith(`${folder}/`) || pathname.includes("..")) return null;
    try {
        return decodeURIComponent(url.pathname) === `/${pathname}` ? url : null;
    } catch {
        return null;
    }
}

export async function removeBlob(url: string) {
    if (!blobUrl(url)) return;
    await del(url)
}