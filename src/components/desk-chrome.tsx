"use client";

import { signOut } from "next-auth/react";
import { format } from "date-fns";
import { Bell, Clock3, Heart, Home, LayoutGrid, ListChecks, LogOut, PenLine, Search, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserMenu } from "@/components/user-menu";
import { siteLinks } from "@/lib/site-nav";
import {
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { markNotificationsRead } from "@/lib/actions";
import type { RoleName } from "@/types";
import { cn } from "cn";


export type DeskNote = {
    id: string;
    href: string;
    title: string;
    body: string;
    at: string;
    unread?: boolean;
};


const rail = [
    { href: "/dashboard", label: "Desk", icon: LayoutGrid },
    { href: "/dashboard/history", label: "History", icon: Clock3 },
    { href: "/dashboard/quizzes", label: "Quizzes", icon: ListChecks },
    { href: "/dashboard/following", label: "Following", icon: Heart },
    { href: "/", label: "Issue", icon: Home },
    { href: "/dashboard/settings", label: "Profile", icon: Settings },
];


export function DeskChrome({
    name,
    image,
    role,
    notes,
    children,
}: {
    name: string;
    image?: string | null;
    role: RoleName;
    notes: DeskNote[];
    children: ReactNode;
}) {
    const pathname = usePathname();
    const first = name.split(" ")[0] || name;
    const [confirm, setConfirm] = useState(false);
    const [inbox, setInbox] = useState(false);
    const [seen, setSeen] = useState(false);
    const unread = seen ? 0 : notes.filter((note) => note.unread).length;

    function openInbox() {
        setInbox(true);
        if (unread) {
            setSeen(true);
            void markNotificationsRead();
        }
    }
    return (
        <div className="min-h-screen bg-muted p-3 text-foreground sm:p-5">
            <div className="mx-auto flex min-h-calc(100svh-1.5rem)] max-w-360 flex-col
            rounded-[32px] bg-background px-4 py-5 sm:px-6">
            {/* <div className="mx-auto flex min-h-calc(100svh-1.5rem)] max-w-360 flex-col
            rounded-[32px] bg-background px-4 py-5 sm:px-6"> */}
                <header className="grid items-center gap-4 lg:grid-cols-[4.25rem_minmax(0,1fr)]]">
                    <Logo mark className="hidden justify-self-center lg:inline-flex" />
                    <div className="flex min-w-0 flex-wrap items-center gap-3">
                        <Logo mark className="lg:hidden" />
                        <div className="min-w-0 flex-1 md:flex-none">
                            <p className="truncate text-xl font-semibold tracking-tight sm:text-2xl">
                                Hello {first}!
                            </p>
                            <p className="truncate text-sm text-muted-foreground">
                                Saved stories, reading, and quiz scores
                            </p>
                        </div>
                        <nav className="hidden items-center gap-1 xl:flex" aria-label="Lumina">
                            {siteLinks.filter((item) => item.href !== "/").map((item) => {
                                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        aria-current={active ? "page" : undefined}
                                        className={cn(
                                            `inline-flex h-9 items-center rounded-fll px-3 text-sm font-medium
                                        transition-colors`,
                                            active ? "bg-foreground text-background" : "text-muted-foreground hover:bg-card hover:text-foreground"
                                        )}
                                    >
                                        {item.label}
                                    </Link>
                                )
                            })}
                        </nav>
                        <form action="/search" className="order-last flex h-12 w-full items-center
                        rounded-full bg-card pr-1 pl-4 shadow-[0_8px_24px_-18px_rgba(12,12,14,0.28)]
                        md:order-0 md:ml-auto md:max-w-sm lg:max-w-md">
                            <label className="sr-only" htmlFor="desk-search">
                                Search stories
                            </label>
                            <input
                                id="desk-search" name="q" placeholder="Search..." className="h-full min-w-0
                                flex-1 bg-transparent text-sm text-foreground outline-none
                                placeholder:text-muted-foreground" />
                            <button type="submit" className="grid size-10 place-items-center rounded-full
                                bg-foreground text-background" aria-label="Search">
                                <Search className="size-4" />
                            </button>
                        </form>
                        <div className="flex items-center gap-2">
                            <ThemeToggle compact />
                            <button
                                type="submit"
                                className="relative grid size-11 shrink-0 place-items-center rounded-full
                            bg-card text-foreground shadow-[0_8px_24px_-18px_rgba(12,12,14,0.28)]
                            transition hover:bg-muted"
                                aria-label={unread ? `Notification, ${unread} unread` : "Notification"}
                                onClick={openInbox}
                            >
                                <Bell className="size-4" />
                                {unread ? (
                                    <span className="absolute -top-0.5 -right-0.5 grid min-w-4.5 min-h-4.5
                                    place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold
                                    text-primary-foreground tabular-nums">
                                        {unread > 9 ? "9*" : unread}
                                    </span>
                                ) : null}
                            </button>
                        </div>
                    </div>
                </header>
                <div className="mt-5 flex min-h-0 flex-1 gap-4">
                    <nav className="hidden w-17 shrink-0 flex-col items-center gap-2
                    self-stretch rounded-full bg-card py-3 lg:flex" aria-label="Desk">
                        {rail.map((item) => (
                            <RailLink key={item.href} {...item} active={isActive(pathname, item.href)} />
                        ))}
                        <button
                            type="button"
                            className="mt-auto grid size-11 place-items-center rounded-full border
                            border-destructive/30 bg-destructive/10 text-destructive transition
                            hover:bg-destructive hover:text-white"
                            aria-label="Sign out"
                            onClick={() => setConfirm(true)}
                        >
                            <LogOut className="size-4" />
                        </button>
                        <span className="mb-1">
                            <UserMenu name={name} image={image} role={role} />
                        </span>
                    </nav>
                    <div className="min-w-0 flex-1">
                        <nav className="mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:hidden"
                            aria-label="Desk">
                            {rail.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={cn(
                                        "inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-sm",
                                        isActive(pathname, item.href) ? "bg-foreground text-background" : "bg-card text-muted-foreground",
                                    )}
                                >
                                    <item.icon className="size-4" />
                                    {item.label}
                                </Link>
                            ))}
                            {role !== "USER" ? (
                                <Link href="/writer" className="inline-flex h-9 shrink-0 items-center gap-2
                                rounded-full bg-card px-3 text-sm text-muted-foreground">
                                    <PenLine className="size-4" />
                                    Writer desk
                                </Link>
                            ) : null}
                            <button
                                type="button"
                                className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border
                            border-destructive/30 bg-destructive/10 px-3 text-sm text-destructive"
                                onClick={() => setConfirm(true)}
                            >
                                <LogOut className="size-4" />
                                Sign out
                            </button>
                        </nav>
                        {children}
                    </div>
                </div>
            </div>
           
                        <SheetContent isOpen={inbox} onOpenChange={setInbox} side="right" className="w-full bg-card sm:max-w-sm">
                    <SheetHeader>
                        <SheetTitle>Notifications</SheetTitle>
                        <SheetDescription>New stories from writers and section you follow, plus your recent
                            activity.
                        </SheetDescription>
                    </SheetHeader>
                    <ul className="flex flex-col gap-2 overflow-y-auto px-4 pb-6">
                        {notes.map((note) => (
                            <li key={note.id}>
                                <Link
                                    href={note.href} onClick={() => setInbox(false)}
                                    className={cn("block rounded-2xl bg-muted px-3 py-3 hover:bg-accent", note.unread && !seen &&
                                        "ring-1 ring-primary/40")}>
                                    {note.unread ? <span className="mb-1 block text-[11px] font-semibold
                                tracking-wide text-primary uppercase">{note.body}</span> : null}
                                    <span className="block text-sm font-medium text-foreground">{note.body}</span>
                                    {note.unread ? null : <span className="mt-1 block text-2xl
                                text-muted-foreground">{note.body}</span>}
                                    <time className="mt-1 block text-xs text-muted-foreground"
                                        dateTime={note.at}>
                                        {format(new Date(note.at), "d mmm, h:mm a")}
                                    </time>
                                </Link>
                            </li>
                        ))}
                        {notes.length === 0 ? <li className="rounded-2xl bg-muted px-3 py-4 text-sm
                        text-muted-foreground">Nothing yet. Follow a writer or a section and new stories
                            will land here.</li> : null}
                    </ul>
            </SheetContent>
            <AlertDialogContent isOpen={confirm} onOpenChange={setConfirm}>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Sign out of Lumina?</AlertDialogTitle>
                        <AlertDialogDescription>You will leave the desk. Saved stories and quiz scores
                            stay on this account.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Stay</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={() => signOut({ callbackUrl: "/" })}>
                            Sign out
                        </AlertDialogAction>
                    </AlertDialogFooter>
            </AlertDialogContent>
        </div>
    );
}



function RailLink({ href, label, icon: Icon, active }: { href: string; label: string; icon: typeof Home; active: boolean }) {
    return (
        <Link
            href={href}
            aria-label={label}
            aria-current={active ? "page" : undefined}
            className={cn("grid size-11 place-items-center rounded-full transition-colors", active
                ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted"
            )}
        >
            <Icon className="size-4" />
        </Link>
    );
}

function isActive(pathname: string, href: string) {
    if (href === "/") return pathname === "/";
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
 }