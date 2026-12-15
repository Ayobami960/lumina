"use client";

import {cn} from "cn";
import Link from "next/link";
import { usePathname } from "next/navigation"
import { siteLinks } from "@/lib/site-nav";


export function SiteNav() {
    const pathname = usePathname();
    return (
        <nav className="hidden items-center justify-center gap-1 lg:flex" aria-label="Primary">
            {siteLinks.map((item) => {
                const active = item.href === "/" ? pathname === "/" : pathname === item.href ||
                pathname.startsWith(`${item.href}/`);
                return (
                    <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                        `inline-flex h-9 items-center rounded-full px-3 text-sm font-semibold transition
                        focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none`,
                        active ? "text-primary" : "text-muted-foreground hover:text-primary",
                    )}
                    >
                        {item.label}
                    </Link>
                )
            })}

        </nav>
    )
}