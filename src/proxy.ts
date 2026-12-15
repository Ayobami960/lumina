
import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

import { prisma } from "@/lib/prisma";


/*Route Constants*/


const AUTH_ROUTES = ["/login", "/register"];

const PROTECTED_ROUTES = [
  "/admin",
  "/writer",
  "/dashboard",
];


/*Cookie Helpers*/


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


/*Route Helpers*/


function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_ROUTES.some(
    (route) =>
      pathname === route ||
      pathname.startsWith(`${route}/`)
  );
}

function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some(
    (route) =>
      pathname === route ||
      pathname.startsWith(`${route}/`)
  );
}

function loginUrl(request: NextRequest) {
  const login = new URL("/login", request.url);

  const nextPath =
    request.nextUrl.pathname + request.nextUrl.search;

  login.searchParams.set("next", nextPath);

  return login;
}

function getDashboardRoute(role: string): string {
  switch (role) {
    case "ADMIN":
      return "/admin";

    case "WRITER":
      return "/writer";

    case "USER":
      return "/dashboard";

    default:
      return "/";
  }
}


/*Proxy Handler*/


export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  const protectedRoute = isProtectedRoute(pathname);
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

  // Verify user against database.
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


  /*Role-Based Access Control*/


  // ADMIN routes: ADMIN only.
  if (
    (pathname === "/admin" || pathname.startsWith("/admin/")) &&
    user.role !== "ADMIN"
  ) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // WRITER routes: WRITER only.
  if (
    (pathname === "/writer" || pathname.startsWith("/writer/")) &&
    user.role !== "WRITER"
  ) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // Dashboard routes: USER only.
  if (
    (pathname === "/dashboard" ||
      pathname.startsWith("/dashboard/")) &&
    user.role !== "USER"
  ) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // Redirect authenticated users away from login/register.
  if (authRoute) {
    return NextResponse.redirect(
      new URL(getDashboardRoute(user.role), request.url)
    );
  }

  return NextResponse.next();
}


/*Matcher*/

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};
