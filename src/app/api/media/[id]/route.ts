import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth-guards";
import { removeCloudinaryImage } from "@/lib/cloudinary";
import { blobUrl, removeBlob } from "@/lib/media";
import { prisma } from "@/lib/prisma";

export async function DELETE(_request: Request, { params }: { params: Promise< {id: string }>}) {
    const user = await currentUser();
    if (!user || (user.role !== "WRITER" && user.role !== "ADMIN")) {
        return NextResponse.json({ error: "Sign in as a writer"}, { status: 401});
    }

    const { id } = await params;
    const media = await prisma.media.findFirst({
        where: { id, ...(user.role === "ADMIN" ? {} : { userId: user.id })},
    });
    if (!media) return NextResponse.json({ error: "File not found"}, { status: 404});
    try {
        if (blobUrl(media.url)) await removeBlob(media.url);
        else await removeCloudinaryImage(media.pathname);
    } catch (error) {
        return NextResponse.json({ error: "Could not delete the file"}, { status: 502});
    }
    await prisma.media.delete({ where: { id }});
    return NextResponse.json({ ok: true});
}

