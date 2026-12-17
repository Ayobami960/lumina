import { createHash } from "node:crypto";

export const CLOUDINARY_FOLDER = "lumina";

export function mediaFolder(userId: string): string {
  return `${CLOUDINARY_FOLDER}/${userId}`;
}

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

export function cloudinaryImage(
  value: string,
  publicId: string,
  cloud: string,
  folder = CLOUDINARY_FOLDER
): URL | null {
  if (!publicId.startsWith(`${folder}/`) || publicId.includes("..") || publicId.length > 200) {
    return null;
  }

  try {
    const url = new URL(value);
    const path = decodeURIComponent(url.pathname);
    const owned =
      path.startsWith(`/${cloud}/image/upload/`) &&
      (path.includes(`/${publicId}`) || path.endsWith(`/${publicId}`));

    if (url.protocol !== "https:" || url.hostname !== "res.cloudinary.com" || !owned) {
      return null;
    }

    return url;
  } catch {
    return null;
  }
}