"use client";

import { signOut } from "next-auth/react";
import {
  Bookmark,
  Clock3,
  FolderTree,
  Heart,
  ListChecks,
  LogOut,
  Mail,
  MessageSquare,
  PenLine,
  Settings,
  UserRound,
  Users,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

import type { RoleName } from "@/types";

import {
  accountMenuOpen,
  setAccountMenuOpen,
  subscribeAccountMenu,
} from "@/lib/account-menu-store";

// Generate user initials.
function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) return "?";

  const first = parts[0]?.[0] ?? "";
  const last =
    parts.length > 1
      ? parts[parts.length - 1]?.[0] ?? ""
      : "";

  return `${first}${last}`.toUpperCase();
}

function roleLabel(role: RoleName): string {
  return role === "USER" ? "Reader" : role === "WRITER" ? "Writer" : "Admin";
}

interface UserMenuProps {
  name: string;
  image?: string | null;
  role: RoleName;
}

export function UserMenu({
  name,
  image,
  role,
}: UserMenuProps) {
  const router = useRouter();
  const pathname = usePathname();

  const open = useSyncExternalStore(
    subscribeAccountMenu,
    accountMenuOpen,
    () => false
  );

  // Close the account menu after route navigation.
  useEffect(() => {
    setAccountMenuOpen(false);
  }, [pathname]);

  // Handle navigation.
  const navigateTo = useCallback(
    (href: string) => {
      setAccountMenuOpen(false);
      router.push(href);
    },
    [router]
  );

  // Reusable menu navigation item.
  const menuLink = (
    href: string,
    icon: ReactNode,
    label: string
  ) => (
    <DropdownMenuItem
      key={href}
      className="cursor-pointer rounded-lg px-2 py-2"
      onAction={() => navigateTo(href)}
    >
      {icon}
      <span>{label}</span>
    </DropdownMenuItem>
  );

  // Handle logout.
  const handleSignOut = async () => {
    setAccountMenuOpen(false);

    await signOut({
      callbackUrl: "/",
    });
  };

  return (
    <DropdownMenuTrigger
      isOpen={open}
      onOpenChange={setAccountMenuOpen}
    >
      {/* Account trigger */}
      <button
        type="button"
        className="size-9 shrink-0 overflow-hidden rounded-full border border-border p-0 outline-none transition hover:border-foreground/40 focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Account menu for ${name}`}
      >
        <Avatar className="size-full after:border-0">
          {image ? (
            <AvatarImage src={image} alt="" />
          ) : null}

          <AvatarFallback className="bg-foreground text-[11px] font-semibold tracking-wide text-background">
            {initials(name)}
          </AvatarFallback>
        </Avatar>
      </button>

      {/* Dropdown content */}
      <DropdownMenu
        placement="bottom end"
        offset={8}
        className="w-72 rounded-2xl p-2"
      >
        {/* Account information */}
        <DropdownMenuLabel className="px-2 py-2 font-normal">
          <div className="flex items-center gap-3">
            <Avatar className="size-11">
              {image ? (
                <AvatarImage src={image} alt="" />
              ) : null}

              <AvatarFallback className="bg-foreground text-sm font-semibold text-background">
                {initials(name)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0">
              <p className="truncate font-sans text-sm font-semibold text-foreground">
                {name}
              </p>

              <span className="mt-1 inline-flex rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-medium capitalize text-primary">
                {roleLabel(role)}
              </span>
            </div>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        {/* Reader workspace */}
        {role === "USER" && (
          <DropdownMenuGroup>
            <DropdownMenuLabel className="px-2 pt-1 uppercase tracking-[0.14rem]">
              Desk
            </DropdownMenuLabel>

            {menuLink("/dashboard", <Bookmark />, "Saved")}

            {menuLink(
              "/dashboard/history",
              <Clock3 />,
              "History"
            )}

            {menuLink(
              "/dashboard/quizzes",
              <ListChecks />,
              "Quizzes"
            )}

            {menuLink(
              "/dashboard/following",
              <Heart />,
              "Following"
            )}

            {menuLink(
              "/dashboard/settings",
              <UserRound />,
              "Profile"
            )}
          </DropdownMenuGroup>
        )}

        {/* Writer workspace */}
        {role === "WRITER" && (
          <DropdownMenuGroup>
            <DropdownMenuLabel className="px-2 pt-1 uppercase tracking-[0.14em]">
              Writer
            </DropdownMenuLabel>

            {menuLink("/writer", <PenLine />, "Stories")}

            {menuLink(
              "/writer/new",
              <PenLine />,
              "New story"
            )}

            {menuLink(
              "/writer/taxonomy",
              <FolderTree />,
              "Categories"
            )}
          </DropdownMenuGroup>
        )}

        {/* Admin workspace */}
        {role === "ADMIN" && (
          <DropdownMenuGroup>
            <DropdownMenuLabel className="px-2 pt-1 uppercase tracking-[0.14em]">
              Admin
            </DropdownMenuLabel>

            {menuLink("/admin", <Users />, "Analytics")}

            {menuLink(
              "/admin/users",
              <Users />,
              "Users"
            )}

            {menuLink(
              "/admin/content",
              <Settings />,
              "Content"
            )}

            {menuLink(
              "/admin/comments",
              <MessageSquare />,
              "Comments"
            )}

            {menuLink(
              "/admin/subscribers",
              <Mail />,
              "Newsletter"
            )}

            {menuLink(
              "/admin/settings",
              <Settings />,
              "Site settings"
            )}
          </DropdownMenuGroup>
        )}

        <DropdownMenuSeparator />

        {/* Sign out */}
        <DropdownMenuItem
          variant="destructive"
          className="mx-1 cursor-pointer rounded-lg px-2 py-2"
          onAction={handleSignOut}
        >
          <LogOut />
          <span>Sign out</span>
        </DropdownMenuItem>
      </DropdownMenu>
    </DropdownMenuTrigger>
  );
}