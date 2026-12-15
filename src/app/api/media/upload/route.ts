import { handleUpload, type HandleUploadBody} from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth-guards";
import { mediaFolder } from "@/lib/cloudinary";
import { mediaLimit, mediaTypes} from "@/lib/media";

// The browser asks for its folder before uploading. since the upload path is chosen client-side.
export async function GET() {
    const user = await currentUser();
    if (!user || (user.role !== "WRITER" && user.role !== "ADMIN")) {
        return NextResponse.json({ error: "Sign in as a writer to upload"}, { status: 401});
    }
    return NextResponse.json({ folder: mediaFolder(user.id)});
}

export async function POST(request: Request) {
    const body = (await request.json()) as HandleUploadBody;
    try {
        const result =  await handleUpload({
            body,
            request,
            onBeforeGenerateToken: async (pathname) => {
                const user = await currentUser();
                if (!user || (user.role !== "WRITER" && user.role !== "ADMIN")) {
                    throw new Error("Sign in as a writer to upload")
                }
                if (!pathname.startsWith(`${mediaFolder(user.id)}/`) || pathname.includes("--"))
                    throw new Error("Invalid upload path");
                return {
                    allowedContentTypes: Object.keys(mediaTypes),
                    maximumSizeInBytes: mediaLimit,
                    addRandomSuffix: true,
                    tokenPayload: JSON.stringify({ userid: user.id})
                };
            },
            onUploadCompleted: async () => {
                // The browser records the file with POST /api/media. This hook does not run on localhost
            },
        });
        return NextResponse.json(result)
    } catch (error) {
        const message = error instanceof Error ? error.message : "Upload failed";
        return NextResponse.json({ error: message}, { status: message.includes("Sign in") ? 401: 400})
    }
}