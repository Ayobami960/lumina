import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { PageSkeleton } from "@/components/page-skeleton";
import { requireRole } from "@/lib/auth-guards";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
    title: "Admin",
    description: "Lumina administration",
    path: "/admin",
    noIndex: true,
});

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    return (
        <Suspense fallback={<PageSkeleton/>}>
            <Frame>{children}</Frame>
        </Suspense>
    );
}

async function Frame({ children }: { children: React.ReactNode }) {
    const user = await requireRole(["ADMIN"]);
    return (
        <DashboardShell desk="writer" user={{ name: user.name, image: user.image, role: user.role}}>
            <Suspense fallback={<PageSkeleton/>}>{children}</Suspense>
        </DashboardShell>
    )
}