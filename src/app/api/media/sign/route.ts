import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth-guards";
import { cloudinarySign, mediaFolder } from "@/lib/cloudinary";


export async function POST() {
    const user = await currentUser();
    if (!user || (user.role !== "WRITER" && user.role !== "ADMIN")) {
        return NextResponse.json({ error: "Sign in as a writer to upload"}, { status: 403});
    }
    const signed = cloudinarySign(mediaFolder(user.id));
    if (!signed) return NextResponse.json({ error: "Cloudinary is not configured"}, { status: 503});
    return NextResponse.json(signed);
}