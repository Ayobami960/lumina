import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "@/auth";
import { homeForRole } from "@/lib/roles";
import { prisma } from './prisma';


export const currentUser = cache(async () => {
    // Auth.js mints a CSRF token with crypto.getRandomValue on every auth() call.
    // connection() keeps that off the prerender.
    await connection();
    const session = await auth().catch(() => null);
    if (!session?.user?.id) return null;
    const user = await prisma.user.findUnique({ where: { id: session.user.id }});
    if (!user || user.banned) return null;
    return user;
});

export  async function requireUser () {
    const user = await currentUser();
    if (!user) redirect("/login");
    return user;
};

export async function requireRole(roles: Role[]) {
    const user = await requireUser();
    if (!roles.includes(user.role)) redirect(homeForRole(user.role));
    return user;
};

