
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Separator } from "./ui/separator";

import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import { UserMenu } from "@/components/user-menu";
import type { RoleName } from "@/types";

import {
  BarChart3,
  FileText,
  Mail,
  MessageSquare,
  PenLine,
  Settings,
  ShieldCheck,
  Users,
  LayoutGrid,
  Menu,
  ExternalLink,
} from "lucide-react";

type Desk = "writer" | "admin";

const desks = {
  writer: {
    title: "Writer desk",
    blurb: "Draft, schedule, and publish stories.",
    links: [
      { href: "/writer", label: "Stories", icon: FileText },
      { href: "/writer/new", label: "New story", icon: PenLine },
      { href: "/writer/taxonomy", label: "Categories & tags", icon: FileText },
    ],
  },

  admin: {
    title: "Admin",
    blurb: "Readers, roles, moderation, and site settings.",
    links: [
      { href: "/admin", label: "Analytics", icon: BarChart3 },
      { href: "/admin/users", label: "Users", icon: Users },
      { href: "/admin/content", label: "Content", icon: ShieldCheck },
      { href: "/admin/comments", label: "Comments", icon: MessageSquare },
      { href: "/admin/subscriber", label: "Newsletter", icon: Mail },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
} as const;


function isActive(pathname: string, href: string) {
  if (href === "/writer") {
    return (
      pathname === "/writer" ||
      pathname.startsWith("/writer/articles")
    );
  }

  if (href === "/admin") {
    return pathname === "/admin";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}


export function DashboardShell({
  desk,
  user,
  children,
}: {
  desk: Desk;
  user: {
    name: string;
    image: string | null;
    role: RoleName;
  };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const config = desks[desk];

  const switches = [
    {
      href: "/dashboard",
      label: "Reader desk",
      icon: LayoutGrid,
      show: true,
    },
    {
      href: "/writer",
      label: "Writer desk",
      icon: PenLine,
      show: desk !== "writer",
    },
    {
      href: "/admin",
      label: "Admin desk",
      icon: ShieldCheck,
      show: desk !== "admin" && user.role === "ADMIN",
    },
  ].filter((item) => item.show);

  return (
    <div className="min-h-screen bg-muted/60 p-2 sm:p-4">
      <div className="mx-auto flex min-h-[calc(100svh-1rem)] max-w-[1600px] flex-col overflow-hidden rounded-2xl bg-background shadow-sm sm:min-h-[calc(100svh-2rem)] sm:rounded-[28px]">

      
        <header className="sticky top-0 z-40 flex min-h-16 w-full items-center gap-3 border-b bg-background/95 px-3 backdrop-blur-xl sm:px-5 lg:gap-4">

          {/* Mobile menu */}
          <Sheet>
            <SheetTrigger >
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 lg:hidden"
                aria-label="Open desk menu"
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>

            <SheetContent
              side="left"
              className="flex w-[min(20rem,85vw)] flex-col p-0"
            >
              <SheetHeader className="border-b p-6 text-left">
                <SheetTitle>{config.title}</SheetTitle>
                <SheetDescription>
                  {config.blurb}
                </SheetDescription>
              </SheetHeader>

              <nav
                className="flex flex-col gap-1 px-4 py-4"
                aria-label={config.title}
              >
                {config.links.map((link) => {
                  const Icon = link.icon;
                  const active = isActive(pathname, link.href);

                  return (
                    <SheetClose  key={link.href}>
                      <Link
                        href={link.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                          active
                            ? "bg-foreground text-background"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                      >
                        <Icon className="size-4 shrink-0" />
                        {link.label}
                      </Link>
                    </SheetClose>
                  );
                })}

                <Separator className="my-3" />

                {switches.map((link) => {
                  const Icon = link.icon;

                  return (
                    <SheetClose  key={link.href}>
                      <Link
                        href={link.href}
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      >
                        <Icon className="size-4" />
                        {link.label}
                      </Link>
                    </SheetClose>
                  );
                })}

                <Separator className="my-3" />

                <SheetClose >
                  <Link
                    href="/"
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <ExternalLink className="size-4" />
                    <span>View the site</span>
                  </Link>
                </SheetClose>
              </nav>
            </SheetContent>
          </Sheet>

          {/* Brand */}
          <div className="flex shrink-0 items-center">
            <Logo />
          </div>

          {/* Current desk badge */}
          <Badge
            variant="outline"
            className="hidden shrink-0 rounded-full px-2.5 py-1 text-xs font-medium sm:inline-flex"
          >
            {config.title}
          </Badge>

          {/* Main navigation */}
          <nav
            className="hidden min-w-0 flex-1 items-center gap-1 lg:flex"
            aria-label={config.title}
          >
            {config.links.map((link) => {
              const Icon = link.icon;
              const active = isActive(pathname, link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-medium transition-all duration-200",
                    active
                      ? "bg-foreground text-background shadow-sm"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right-side actions */}
          <div className="ml-auto flex shrink-0 items-center gap-1.5">

            {/* Desk switching */}
            <div className="hidden items-center gap-1 xl:flex">
              {switches.map((link) => {
                const Icon = link.icon;

                return (
                  <Button
                    key={link.href}
                    variant="ghost"
                    size="sm"
                    
                    className="h-9 gap-2 rounded-full px-3 text-sm font-medium text-muted-foreground hover:text-foreground"
                  >
                    <Link href={link.href} className="flex  gap-2">
                      <Icon className="size-4" />
                      {link.label}
                    </Link>
                  </Button>
                );
              })}
            </div>

            {/* View website */}
            <Button
              variant="outline"
              size="sm"
              
              className="hidden h-9 rounded-full px-3 sm:inline-flex"
            >
              <Link href="/" className="flex  gap-2">
                <ExternalLink className="size-4" />
               <span> View the site</span>
              </Link>
            </Button>

            {/* Theme */}
            <ThemeToggle compact />

            {/* User account */}
            <UserMenu
              name={user.name}
              image={user.image}
              role={user.role}
            />
          </div>
        </header>

       
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
