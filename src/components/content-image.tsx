"use client";

import Image, { type ImageLoader, type ImageProps } from "next/image";
import { useState } from "react";

const fallbackSrc = "/cover-fallback.svg";
const remoteImageHosts = new Set([
    "images.unsplash.com",
    "res.cloudinary.com",
    "lh3.googleusercontent.com",
    "avatars.githubusercontent.com",
]);

function isAllowedImageSource(src: string | null | undefined): src is string {
    const value = src?.trim() ?? "";
    if (value.startsWith("/") && !value.startsWith("//")) return true;

    try {
        const url = new URL(value);
        return url.protocol === "https:" && (
            remoteImageHosts.has(url.hostname) ||
            (url.hostname.endsWith(".public.blob.vercel-storage.com") &&
                url.hostname.split(".").length === 5)
        );
    } catch {
        return false;
    }
}

function safeSource(src: string | undefined) {
    const value = src?.trim() ?? "";
    return isAllowedImageSource(value) ? value : fallbackSrc;
}

function isUnsplash(src: string) {
    try {
        return new URL(src).hostname === "images.unsplash.com";
    } catch {
        return false;
    }
}

const unsplashLoader: ImageLoader = ({ src, width, quality }) => {
    const url = new URL(src);
    url.searchParams.set("auto", "format");
    url.searchParams.set("w", String(width));
    url.searchParams.set("q", String(quality ?? 75));
    return url.toString();
};

export function ContentImage({
    src,
    unoptimized,
    alt,
    ...props
}: Omit<ImageProps, "src" | "onError"> & { src?: string | null }) {
    const source = safeSource(src ?? undefined);
    const [failedSource, setFailedSource] = useState<string | null>(null);
    const displayedSource = failedSource === source ? fallbackSrc : source;
    const isFallback = displayedSource === fallbackSrc;
    const isUnsplashSource = isUnsplash(displayedSource);

    return (
        <Image
            {...props}
            src={displayedSource}
            alt={alt}
            loader={isUnsplashSource ? unsplashLoader : props.loader}
            unoptimized={unoptimized || isFallback}
            onError={isFallback ? undefined : () => setFailedSource(source)}
        />
    );
}

export { isAllowedImageSource };