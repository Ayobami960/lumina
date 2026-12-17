import { Suspense } from "react";
import { DeskHeading } from "@/components/desk-heading";
import { PageSkeleton } from "@/components/page-skeleton";
import { SettingsForm} from "@/components/profile-form";
import { Card , CardContent} from "@/components/ui/card";
import { requireRole } from "@/lib/auth-guards";
import { getSettings } from "@/lib/queries";


export default function SettingsPage() {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <SiteSettings />
        </Suspense>
    );
}


async function SiteSettings() {
    await requireRole(["ADMIN"]);
    const settings = await getSettings();
    return (
        <div className="max-w-2xl space-y-8">
            <DeskHeading title="Site settings" description="The name, tagline, and description
            shown across the public site and footer"/>
            <Card className="rounded-2xl">
                <CardContent>
                    <SettingsForm
                        values={{
                            siteName: settings.siteName,
                            tagline: settings.tagline,
                            description: settings.description,
                        }}
                    />
                </CardContent>
            </Card>
        </div>
    )
}