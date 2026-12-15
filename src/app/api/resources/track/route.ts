import { NextResponse } from "next/server";
import {z} from "zod";
import { currentUser } from "@/lib/auth-guards";
import { trackUnsplashDownload } from "@/lib/resources";

const bodySchema = z.object({ download: z.string().url() });

export async function POST(request: Request) {
    const user = await currentUser();
    if (!user || (user.role !== "WRITER" && user.role !== "ADMIN")) {
        return NextResponse.json({ error: "Sign in as a writer"}, { status: 400});

    const parsed = bodySchema.safeParse(await request.json())
    if (!parsed.success) return NextResponse.json({ error: "Nothing to record" }, { status: 400})
        try{
            await trackUnsplashDownload(parsed.data.download);
            return NextResponse.json({ ok: true })
        } catch (error) {
            const message = error instanceof Error ? error.message : "Clould not record the downlaod";
            return NextResponse.json({ error: message}, { status: 400})
        }
    }
}