
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { currentUser } from "@/lib/auth-guards";
import { MobileNav } from "@/components/mobile-nav";
import { UserMenu } from "@/components/user-menu";

/**
 * Mobile navigation with authentication context.
 */
export async function HeaderMobileNav() {
  const user = await currentUser();

  return (
    <MobileNav
      user={
        user
          ? {
              name: user.name,
              role: user.role,
            }
          : null
      }
    />
  );
}

/**
 * Header authentication actions.
 *
 * Guest:
 * - Sign in
 * - Join
 *
 * USER:
 * - Account menu
 * - Your desk
 *
 * WRITER / ADMIN:
 * - Account menu
 * - Write
 */
export async function HeaderAction() {
  const user = await currentUser();

  const href = !user
    ? "/register"
    : user.role === "ADMIN"
      ? "/admin"
      : user.role === "WRITER"
        ? "/writer"
        : "/dashboard";

  const label = !user
    ? "Join"
    : user.role === "ADMIN"
      ? "Admin"
      : user.role === "WRITER"
        ? "Write"
        : "Your desk";

  const shortLabel = !user
    ? "Join"
    : user.role === "ADMIN"
      ? "Admin"
      : user.role === "WRITER"
        ? "Write"
        : "Desk";

  return (
    <div className="flex shrink-0 items-center gap-1">
      {/* Guest sign-in button / authenticated account menu */}
      {user ? (
        <UserMenu
          name={user.name}
          image={user.image}
          role={user.role}
        />
      ) : (
        <Link
          href="/login"
          className="
            hidden h-9 items-center rounded-full
            border border-border bg-card px-3.5
            text-sm font-medium text-foreground
            transition hover:bg-muted
            focus-visible:ring-2 focus-visible:ring-ring
            focus-visible:outline-none sm:inline-flex
          "
        >
          Sign in
        </Link>
      )}

      {/* Primary action */}
      <Link
        href={href}
        className="
          group inline-flex h-9 items-center gap-2
          rounded-full bg-foreground py-1
          pr-1 pl-3.5 text-sm font-semibold
          text-background transition hover:bg-primary
          focus-visible:ring-2 focus-visible:ring-ring
          focus-visible:outline-none
        "
      >
        <span className="sm:hidden">{shortLabel}</span>

        <span className="hidden sm:inline">{label}</span>

        <span
          className="
            grid size-7 place-items-center
            rounded-full bg-background text-foreground
          "
        >
          <ArrowUpRight
            className="
              size-3.5 transition-transform
              group-hover:translate-x-px
              group-hover:-translate-y-px
            "
          />
        </span>
      </Link>
    </div>
  );
}
