
import { Suspense } from "react";

import { PageSkeleton } from "@/components/page-skeleton";
import { ProfileForm } from "@/components/profile-form";
import { deskPanel } from "@/components/desk-panel";
import { requireRole } from "@/lib/auth-guards";
import { cn } from "@/lib/utils";
import { NewsletterToggle } from "@/components/newsletter-toggle";
import { prisma } from "@/lib/prisma";

export default function FollowingPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Profile />
    </Suspense>
  );
}

function dateValue(value: Date | string | null | undefined): string {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  // Format as YYYY-MM-DD without timezone shifting.
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

async function Profile() {
  const user = await requireRole(["USER"]);
  const subscriber = await prisma.subscriber.findUnique({ where: { email: user.email },
    select: { unsubscribedAt: true }});

  const role =
    user.role.charAt(0) + user.role.slice(1).toLowerCase();

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-sans text-2xl font-semibold tracking-tight text-foreground">
        Profile
      </h1>

      <p className="mt-1 text-sm text-muted-foreground">
        {user.role === "USER" ? "Reader" : role}
      </p>

      <div className={cn(deskPanel, "mt-6 p-6 sm:p-6")}>
        <ProfileForm
          email={user.email}
          name={user.name ?? ""}
          bio={user.bio ?? ""}
          dateOfBirth={dateValue(user.dateOfBirth)}
          location={user.location ?? ""}
          website={user.website ?? ""}
          phone={user.phone ?? ""}
        />
      </div>
      <h2 className="mt-8 font-sans text-lg font-semibold tracking-tight text-foreground">
        Email
      </h2>
      <div className="mt-8 font-sans text-lg font-semibold tracking-tight text-foreground">
        <NewsletterToggle subscribed={Boolean(subscriber && !subscriber.unsubscribedAt)}/>
      </div>
    </div>
  );
}
