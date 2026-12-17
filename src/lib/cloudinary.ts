
import "server-only";

import { CLOUDINARY_FOLDER, cloudinarySignature } from "./cloudinary-utils";

export { cloudinaryImage, cloudinarySignature, mediaFolder } from "./cloudinary-utils";

const FOLDER = CLOUDINARY_FOLDER;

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