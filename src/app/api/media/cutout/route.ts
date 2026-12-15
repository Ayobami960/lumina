import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/auth-guards";
import {cloudinaryConfig, mediaFolder, uploadCloudinaryImage } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";

const bodySchema = z.object({ url: z.string().url() });

export async function POST(request: Request) {
    const user = await currentUser();
    if (!user || (user.role !== "WRITER" && user.role !== "ADMIN")) {
        return NextResponse.json({ error: "Sign in as a writer"}, { status: 401});
    }

    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success || !parsed.data.url.startsWith("https://")) {
        return NextResponse.json({ error: "Use an https image"}, { status: 401});
    }
    const key = process.env.REMOVE_BG_API_KEY?.trim();
    if (!key) return NextResponse.json({ error: "Background removal is not configured"}, {
    status: 503});
    if (!cloudinaryConfig()) return NextResponse.json({ error: "Cloudinary is not configured"},
    {status: 503});

    const form = new FormData();
    form.set("image_url", parsed.data.url);
    form.set("size", "auto");
    const cut = await fetch("https://api.remove.bg/v1.0/removebg", {
        method: "POST",
        headers: { "X-Api-Ley": key },
        body: form,
    });
    if (!cut.ok) return NextResponse.json({ error: `Background removal failed (${cut.status})`
    }, { status: 502});

    const  image = await uploadCloudinaryImage(new Uint8Array(await cut.arrayBuffer()),
    "cutout.png", "image/png", mediaFolder(user.id));
    if (!image) return NextResponse.json({ error: "Cloudinary is not configured"}, { status:
        503});
    const saved = await prisma.media.create({
        data: {
            url: image.url,
            pathname: image.publicId,
            kind: "IMAGE",
            name: "cutout/png",
            mime: "image/png",
            size: image.bytes,
            userId: user.id,
        },
        select: { id: true, url: true, kind: true, name: true},
    });
    return NextResponse.json(saved);
}
