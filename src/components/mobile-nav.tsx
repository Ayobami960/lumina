"use client";

import { useState } from "react";
import { cn } from "cn";
import { ArrowUpRight, BookOpen, Home, Info, LayoutGrid, Menu, MessagesSquare, PenLine, Search, ShieldCheck } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { RoleName } from "@/types";
import { siteLinks } from "@/lib/site-nav";

const icons = { "/": Home, "/articles": BookOpen, "/about": Info, "/search": Search } as const;

export function MobileNav({ user }: { user: { name: string; role: RoleName } | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const desks = user
    ? [
        user.role === "ADMIN"
          ? { href: "/admin", label: "Admin", icon: ShieldCheck }
          : user.role === "WRITER"
            ? { href: "/writer", label: "Writer desk", icon: PenLine }
            : { href: "/dashboard", label: "Your desk", icon: LayoutGrid },
      ]
    : [];

  return (
    <>
      <Button
        variant="ghost"
        size="icon-lg"
        className="rounded-full lg:hidden"
        aria-label="Open menu"
        onPress={() => setIsOpen(true)}
      >
        <Menu />
      </Button>
      <SheetContent
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        side="left"
        className="w-[min(20rem,85vw)]"
      >
        <SheetHeader>
          <SheetTitle className="font-sans text-xl font-bold tracking-tight">
            Lumina<span className="text-primary">.</span>
          </SheetTitle>
          <SheetDescription>
            {user ? `Signed in as ${user.name}` : "A calmer place for technology."}
          </SheetDescription>
        </SheetHeader>

        <nav className="flex flex-col gap-1 px-4" aria-label="Mobile">
          {[...siteLinks, { href: "/chat", label: "Ask Lumina" } as const].map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.href === "/chat" ? MessagesSquare : icons[item.href as keyof typeof icons];
            return (
              <SheetClose
                key={item.href}
                variant="ghost"
                className={cn("h-auto w-full justify-start gap-3 rounded-xl px-3 py-2.5 text-base font-medium", active ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground")}
                onPress={() => {
                  setIsOpen(false);
                  router.push(item.href);
                }}
              >
                <Icon className="size-4" />
                {item.label}
              </SheetClose>
            );
          })}

          {desks.length ? (
            <>
              <Separator className="my-3" />
              {desks.map((item) => (
                <SheetClose
                  key={item.href}
                  variant="ghost"
                  className={cn("h-auto w-full justify-start gap-3 rounded-xl px-3 py-2 text-base font-medium", pathname.startsWith(item.href) ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground")}
                  onPress={() => {
                    setIsOpen(false);
                    router.push(item.href);
                  }}
                >
                  <item.icon className="size-4" />
                  {item.label}
                </SheetClose>
              ))}
            </>
          ) : null}
        </nav>

        {user ? null : (
          <SheetFooter className="gap-2">
            <Button variant="outline" size="lg" className="h-11 w-full rounded-full" onPress={() => {
              setIsOpen(false);
              router.push("/login");
            }}>
              Sign in
            </Button>
            <Button size="lg" className="h-11 w-full justify-between rounded-full bg-foreground pr-1.5 pl-4 text-sm font-semibold text-background" onPress={() => {
              setIsOpen(false);
              router.push("/register");
            }}>
              Join Lumina
              <span className="grid size-8 place-items-center rounded-full bg-background text-foreground">
                <ArrowUpRight className="size-4" />
              </span>
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </>
  );
}
