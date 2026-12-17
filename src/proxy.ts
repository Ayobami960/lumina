import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

import { prisma } from "@/lib/prisma";
import { homeForRole, requiredRoleFor } from "@/lib/roles";

/* Route Constants */

const AUTH_ROUTES = ["/login", "/register"];

/* Cookie Helpers */

function getSessionCookies(request: NextRequest) {
  return request.cookies
    .getAll()
    .filter((cookie) => cookie.name.endsWith("session-token"));
}

function clearSessionCookies(
  response: NextResponse,
  request: NextRequest
) {
  for (const cookie of getSessionCookies(request)) {
    response.cookies.set({
      name: cookie.name,
      value: "",
      path: "/",
      maxAge: 0,
      httpOnly: true,
      sameSite: "lax",
      secure: cookie.name.startsWith("__Secure-"),
    });
  }

  return response;
}

/* Route Helpers */

function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

function loginUrl(request: NextRequest) {
  const login = new URL("/login", request.url);

  const nextPath = request.nextUrl.pathname + request.nextUrl.search;

  login.searchParams.set("next", nextPath);

  return login;
}

/* Proxy Handler */

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  const requiredRole = requiredRoleFor(pathname);
  const protectedRoute = requiredRole !== null;
  const authRoute = isAuthRoute(pathname);

  // Public routes.
  if (!protectedRoute && !authRoute) {
    return NextResponse.next();
  }

  // Validate Auth.js secret.
  const secret = process.env.AUTH_SECRET;

  if (!secret) {
    throw new Error(
      "AUTH_SECRET is missing. Configure it in your environment."
    );
  }

  // Get session cookies.
  const cookies = getSessionCookies(request);

  const secureCookie = cookies.some((cookie) =>
    cookie.name.startsWith("__Secure-")
  );

  // Decode JWT.
  const token = cookies.length
    ? await getToken({
        req: request,
        secret,
        secureCookie,
      })
    : null;

  // Redirect unauthenticated users.
  if (!token?.sub) {
    const response = protectedRoute
      ? NextResponse.redirect(loginUrl(request))
      : NextResponse.next();

    return cookies.length
      ? clearSessionCookies(response, request)
      : response;
  }

  // Verify user against the database. The database role is authoritative.
  const user = await prisma.user.findUnique({
    where: {
      id: token.sub,
    },
    select: {
      id: true,
      role: true,
      banned: true,
    },
  });

  // Reject deleted or banned users.
  if (!user || user.banned) {
    const response = protectedRoute
      ? NextResponse.redirect(loginUrl(request))
      : NextResponse.next();

    return clearSessionCookies(response, request);
  }

  /* Role-Based Access Control: each desk is exclusive to one role. */

  if (requiredRole && user.role !== requiredRole) {
    return NextResponse.redirect(
      new URL(homeForRole(user.role), request.url)
    );
  }

  // Redirect authenticated users away from login/register.
  if (authRoute) {
    return NextResponse.redirect(
      new URL(homeForRole(user.role), request.url)
    );
  }

  return NextResponse.next();
}

/* Matcher */

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};
