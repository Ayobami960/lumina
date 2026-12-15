import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { currentUser } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";

const prefsSchema = z.object({
  topics: z.array(z.string().trim().min(1).max(80)).max(12).default([]),
  length: z.enum(["quick", "any", "deep"]).default("any"),
  learned: z
    .record(z.string().max(80), z.number().int().min(0).max(10_000))
    .default({})
    .refine((value) => Object.keys(value).length <= 30),
});

export async function GET() {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ signedIn: false, prefs: null });
  }

  const row = await prisma.user.findUnique({
    where: { id: user.id },
    select: { chatPrefs: true },
  });

  const parsed = prefsSchema.safeParse(row?.chatPrefs);
  return NextResponse.json({
    signedIn: true,
    prefs: parsed.success ? parsed.data : null,
  });
}

export async function PUT(request: Request) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to save preferences" },
      { status: 401 },
    );
  }

  const payload = await request.json().catch(() => null);
  const parsed = prefsSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid preferences" },
      { status: 400 },
    );
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { chatPrefs: parsed.data as Prisma.InputJsonValue },
  });

  return NextResponse.json({ ok: true });
}
