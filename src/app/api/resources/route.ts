import { NextResponse } from "next/server";
import { currentUser} from "@/lib/auth-guards";
import {  isResourceSource, searchResources } from "@/lib/resources"

export async function GET(request: Request){
    const user = await currentUser();
    if (!user || (user.role !== "WRITER" && user.role !== "ADMIN")) {
        return NextResponse.json({ error: "Sign in as a writer"}, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const source = searchParams.get("source") ?? "";
    const q = searchParams.get("q")?.trim() ?? "";
    if (!isResourceSource(source)) return NextResponse.json({ error: "Type at least 2 characters" }, {
        status: 400});
    if (q.length < 2) return NextResponse.json({ error: "Type at least 2 characters "}, {
        status: 400});
        try {
            const hits = await searchResources(source, q)
            return NextResponse.json(hits.filter((hit) => hit.url));
        } catch (error) {
            const message = error instanceof Error ? error.message : "Lookup failed";
            return NextResponse.json({ error: message }, { status: 502 });
        }
}