export type AppRole = "USER" | "WRITER" | "ADMIN";

export const ROLE_HOME: Record<AppRole, string> = {
  USER: "/dashboard",
  WRITER: "/writer",
  ADMIN: "/admin",
};

export function homeForRole(role: AppRole): string {
  return ROLE_HOME[role] ?? "/";
}

export function requiredRoleFor(pathname: string): AppRole | null {
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    return "USER";
  }

  if (pathname === "/writer" || pathname.startsWith("/writer/")) {
    return "WRITER";
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return "ADMIN";
  }

  return null;
}
