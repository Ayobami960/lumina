
import { Suspense } from "react";

import { Logo } from "@/components/logo";
import { SiteNav } from "@/components/site-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { HeaderMobileNav, HeaderAction } from "@/components/account-menu";

export function SiteHeader() {
  return (
    <header className="sticky top-3 z-40">
      <div className="mx-auto w-full max-w-6xl px-3 sm:px-6 lg:max-w-7xl">
        <div
          className="
            flex h-14 w-full items-center gap-1.5
            rounded-full border bg-card/95
            px-1.5 shadow-[0_10px_30px_-18px_rgba(12,12,14,0.35)]
            backdrop-blur supports-backdrop-filter:bg-card/85
            sm:gap-2 lg:px-4
          "
        >
          {/* Mobile navigation */}
          <Suspense fallback={<span className="size-9 lg:hidden" />}>
            <HeaderMobileNav />
          </Suspense>

          {/* Logo */}
          <Logo />

          {/* Desktop navigation */}
          <div className="flex min-w-0 flex-1 justify-center">
            <Suspense fallback={null}>
              <SiteNav />
            </Suspense>
          </div>

          {/* Theme toggle */}
          <ThemeToggle compact />

          {/* Authentication actions */}
          <Suspense
            fallback={
              <div className="flex items-center gap-1">
                <span className="h-9 w-16 rounded-full bg-muted" />
                <span className="h-9 w-20 rounded-full bg-muted" />
              </div>
            }
          >
            <HeaderAction />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
