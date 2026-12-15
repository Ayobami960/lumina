import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser} from "@/lib/auth-guards";
import { draftDek, draftKeyPoints} from "@/lib/logic";
import { rateLimit} from "@/lib/rate-limit";
import { writeDek, writeKeyPoints, writeQuiz} from "@/lib/resources";

const bodySchema = z.object({
    task: z.enum(["dek", "keyPoints", "quiz"]).default("dek"),
    title: z.string().trim().min(3).max(160),
    notes: z.string().trim().max(2000).optional(),
    count: z.number().int().min(1).max(6).default(3),
});


export async function POST(request: Request) {
    const user = await currentUser();
    if (!user || (user.role !== "WRITER" && user.role !== "ADMIN")) {
        return NextResponse.json({ error: "Sign in as a writer"}, { status: 401});
    }
    if (!rateLimit(`assist:${user.id}`, 30, 10 * 60 * 1000)) {
        return NextResponse.json({ error: "Slow down a little. Try agin in a few minutes."}, {
        status: 429})
    }
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Add a title first"}, {status: 400});
    const { task, title, count } = parsed.data;
    const notes = parsed.data.notes ?? "";


    if (task === "quiz") {
        if (notes.length < 200) return NextResponse.json({ error: "Write more of the story fisrt. The quiz is drafted from it."}, { status: 400});
        try {
            const questions = await writeQuiz(title, notes, count);
            if (!questions.length) throw new Error("No usable questions come back");
            return NextResponse.json({ questions, source: "ai" });
        } catch (error) {
            console.error("[assist] quiz", error);
            return NextResponse.json({ error: "Quiz drafting needs a wroking ANTWROPIC_API_KEY. Write the questions y hand for now."}, { status: 502})
        }
    }

    if (task === "keyPoints") {
        try{
            return NextResponse.json({ points: await writeKeyPoints(title, notes), source: "ai"});
        } catch (error) {
            console.error("[assist] keyPoints", error);
            const points = draftKeyPoints(notes);
            if (!points.length) return NextResponse.json({ error: "Write more of the story first."}, { status: 400});
            return NextResponse.json({ points, source: "draft"});
        }
    }

    try {
        return NextResponse.json({ points: await writeDek(title, notes), source: "ai"});
    } catch (error) {
         console.error("[assist] keyPoints", error);
         const dek = draftDek(notes);
         if (!dek) return NextResponse.json({ error: "Write the opening paragraph first, then try again"}, { status: 400});
         return NextResponse.json({ dek, source: "draft"});
    }
}
