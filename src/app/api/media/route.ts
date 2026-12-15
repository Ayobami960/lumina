import type { MediaKind } from "@prisma/client";
import { currentUser } from "@/lib/auth-guards";
import { cloudinaryConfig, cloudinaryImage, mediaFolder } from "@/lib/cloudinary";
import { blobInFolder} from "@/lib/media";
import { prisma } from "@/lib/prisma";
import { mediaRecordSchema } from "@/lib/schemas/media";
import { NextResponse } from "next/server";

function writer(user: { role: string } | null) {
    return user && (user.role === "WRITER" || user.role === "ADMIN");
}

export async function GET(request: Request) {
    const user = await currentUser();
    if (!writer(user) || !user) return NextResponse.json({ error: "Sign in as a writer"}, {
    status: 401 });
    const kind = new URL(request.url).searchParams.get("kind");
    const rows = await prisma.media.findMany({
        where: {
            ...(user.role === "ADMIN" ? {} : { userId: user.id }),
            ...(kind === "IMAGE" || kind === "AUDIO" || kind === "VIDEO" ? { kind: kind as MediaKind } : {}),
        },
        orderBy: { createdAt: "desc"},
        take: 24,
        select: { id: true, url: true, kind: true, name: true, mime: true, size: true, createdAt: true},
    });
    return NextResponse.json(rows);
}

export async function POST(request: Request) {
    const user = await currentUser();
    if (!writer(user) || !user) return NextResponse.json({ error: "Sign in as a writer"}, {
    status: 401});
    const parsed = mediaRecordSchema.safeParse(await request.json());
    if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid upload"},
        {status: 400});
    }
    const image = parsed.data.mime.startsWith("image/");
    const folder = mediaFolder(user.id);
    const url = image
        ? cloudinaryImage(parsed.data.url, parsed.data.pathname, cloudinaryConfig()?.cloud ?? "",
        folder)
        : blobInFolder(parsed.data.url, parsed.data.pathname, folder);
    if (!url) {
        return NextResponse.json({ error: image ? "That image is not in Cloudinary" : "That file is not in the Lumina store"}, { status: 400});
    }

    const saved = await prisma.media.create({
        data: {
            url: url.toString(),
            pathname: parsed.data.pathname,
            kind: parsed.data.mime.startsWith("audio/") ? "AUDIO" : parsed.data.mime.startsWith(
            "video/") ? "VIDEO" : "IMAGE",
            name: parsed.data.name,
            mime: parsed.data.mime,
            size: parsed.data.size,
            userId: user.id
        },
        select: { id: true, url: true, kind: true, name: true},
    });
    return NextResponse.json(saved, { status: 201});
}