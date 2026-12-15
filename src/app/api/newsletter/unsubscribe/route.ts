import { NextResponse} from "next/server";
import { verifyUnSubscribe} from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { siteUrl } from "@/lib/seo";

export async function GET(request: Request) {
    const params = new URL(request.url).searchParams;
    const email = verifyUnSubscribe(params.get("c") ?? "", params.get("s") ?? "");
    if (!email) return NextResponse.redirect(`${siteUrl}/newsletter?status=invalid`);
    await prisma.subscriber.updateMany({ where: { email, unsubscribedAt: null }, data: {
        unsubscribedAt: new Date() }});
    return NextResponse.redirect(`${siteUrl}/newsletter?status=unsubscribed`);
}