import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { PageSkeleton } from "@/components/page-skeleton";
import { requireRole } from "@/lib/auth-guards";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
    title: "Writer",
    description: "Writer desk",
    path: "/writer",
    noIndex: true,
});

export default function WriterLayout({ children }: { children: React.ReactNode }) {
    return (
        <Suspense fallback={<PageSkeleton/>}>
            <Frame>{children}</Frame>
        </Suspense>
    );
}

async function Frame({ children }: { children: React.ReactNode }) {
    const user = await requireRole(["WRITER", "ADMIN"]);
    return (
        <DashboardShell desk="writer" user={{ name: user.name, image: user.image, role: user.role}}>
            <Suspense fallback={<PageSkeleton/>}>{children}</Suspense>
        </DashboardShell>
    )
}