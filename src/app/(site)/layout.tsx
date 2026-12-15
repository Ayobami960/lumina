import { Suspense } from "react";
import {SiteChat } from "@/components/site-chat";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site.footer";
import { SiteHeader } from "@/components/site-header";

interface SiteLayoutProps {
  children: ReactNode;
}

export default function SiteLayout({
  children,
}: SiteLayoutProps) {
  return (
    <>
      <div id="top" />

      <SiteHeader />

      <main className="flex-1">
        {children}
      </main>

      <SiteFooter />
      <Suspense fallback={null}>
        <SiteChat/>
      </Suspense>
    </>
  );
}
