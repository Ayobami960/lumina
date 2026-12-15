
import "server-only";

import { createHash } from "node:crypto";

const FOLDER = "lumina";

// Each writer upload under their own folder, so a stored public id or blob path proves who uploaded it.
export function mediaFolder(userId: string): string {
  return `${FOLDER}/${userId}`;
}

 // Generate a Cloudinary API signature.

export function cloudinarySignature(
  params: Record<string, string | number>,
  secret: string
): string {
  const serialized = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  return createHash("sha1")
    .update(`${serialized}${secret}`, "utf8")
    .digest("hex");
}


 // Retrieve Cloudinary environment configuration.

export function cloudinaryConfig() {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const key = process.env.CLOUDINARY_API_KEY?.trim();
  const secret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloud || !key || !secret) {
    return null;
  }

  return {
    cloud,
    key,
    secret,
  };
}

export function cloudinarySign(folder: string) {
    const creds = cloudinaryConfig();
    if (!creds) return null;
    const timestamp = Math.floor(Date.now() / 1000);
    return {
        cloudName: creds.cloud,
        apiKey: creds.key,
        timestamp,
        folder,
        signature: cloudinarySignature({ folder, timestamp }, creds.secret)
    };
}


export function cloudinaryImage(value: string, publicId: string, cloud: string, folder = FOLDER): URL | null {
    if (!publicId.startsWith(`${folder}/`) || publicId.includes("..") || publicId.length > 200)
        return null;

    try {
        const url = new URL(value);
        const path = decodeURIComponent(url.pathname);
        const owned = path.startsWith(`/${cloud}/image/upload/`) && (path.includes(`/${publicId}`)
    || path.endsWith(`/${publicId}`));
    if (url.protocol !== "https:" || url.hostname !== "res.cloudinary.com" || !owned) return null;
    return url;
    } catch {
        return null;
    }
}


export async function uploadCloudinaryImage(bytes: Uint8Array, name: string, type: string, folder: string) {
    const creds = cloudinaryConfig();
    const signed = cloudinarySign(folder);
    if (!creds || !signed) return null;
    const body = new FormData();
    body.set("file", new Blob([Buffer.from(bytes)], {type}), name);
    body.set("api_key", signed.apiKey);
    body.set("timestamp", String(signed.timestamp));
    body.set("folder", signed.folder);
    const response = (await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`, {method: "POST", body}));
    const payload = (await response.json()) as { secure_url?: string; public_id?: string; bytes?: number; error?: { message?: string } };
    if (!response.ok || !payload.secure_url || !payload.public_id){
        throw new Error(payload.error?.message ?? "Image upload failed");
    }
    return { url: payload.secure_url, publicId: payload.public_id, bytes: payload.bytes ?? bytes.byteLength }
}

export async function removeCloudinaryImage(publicId: string) {
    const creds = cloudinaryConfig();
    if (!creds || !publicId.startsWith(`${FOLDER}/`)) return;
    const timestamp = Math.floor(Date.now() / 1000);
    const body = new FormData();
    body.set("public_id", publicId);
    body.set("timestamp", String(timestamp));
    body.set("api_key", creds.key);
    body.set("signature", cloudinarySignature({ public_id: publicId, timestamp }, creds.secret));
    const response = await fetch(`https://api.cloudinary.com/v1_1/${creds.cloud}/image/destroy`, { method: "POST", body });
    if (!response.ok) throw new Error("Could not delete the image");
}