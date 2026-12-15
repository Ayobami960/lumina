"use client";

import { upload } from "@vercel/blob/client";

export type UploadedMedia = { id: string; url: string; kind: "IMAGE" | "AUDIO" | "VIDEO";
name: string};

async function record(file: File, stored: { url: string; pathname: string }): Promise<
UploadedMedia> {
    const response = await fetch("/api/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            url: stored.url,
            pathname: stored.pathname,
            name: file.name,
            mime: file.type,
            size: file.size
        }),
    });
    const payload = (await response.json()) as UploadedMedia & { error?: string };
    if (!response.ok) throw new Error(payload.error ?? "Could not save the upload");
    return payload;
}

async function uploadImage(file: File) {
    const signedResponse = await fetch("/api/media/sign", { method: "POST" });
    const signed = (await signedResponse.json()) as {
        cloudName?: string;
        apiKey?: string;
        timestamp?: number;
        signature?: string;
        folder?: string;
        error?: string;
    };
    if (!signedResponse.ok || !signed.cloudName || !signed.apiKey || !signed.signature || !signed.folder) {
        throw new Error(signed.error ?? "Cloudinary is not configured");
    }
    const body = new FormData();
    body.set("file", file);
    body.set("api_key", signed.apiKey);
    body.set("timestamp", String(signed.timestamp));
    body.set("signature", signed.signature);
    body.set("folder", signed.folder);
    const uploaded = await fetch(`https://api/cloudinary.com/v1_1/${signed.cloudName}/image/upload`,
    { method: "POST", body} );
    const image = (await uploaded.json()) as { secure_url?: string; public_id?: string; error?: { message?: string } };
    if (!uploaded.ok || !image.secure_url || !image.public_id) {
        throw new Error(image.error?.message ?? "Image upload failed");
    }
    return record(file, { url: image.secure_url, pathname: image.public_id});
}

export async function uploadResource(file: File): Promise<UploadedMedia> {
    if (file.type.startsWith("image/")) return uploadImage(file);
    const safeName = file.name.replace(/[^\w.-]*/g, "-").slice(0, 80) || "file";
    const folderResponse = await fetch("/api/media/upload");
    const target = (await folderResponse.json()) as { folder?: string; error?: string};
    if (!folderResponse.ok || !target.folder) throw new Error(target.error ?? "Could not start the upload");
    const blob = await upload(`${target.folder}/${safeName}`, file, {
        access: "public",
        handleUploadUrl: "/api/media/upload",
    });
    return record(file, { url: blob.url, pathname: blob.pathname});
}