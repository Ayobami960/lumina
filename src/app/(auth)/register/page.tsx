import { Suspense } from "react";
import { AuthStage } from "@/components/login-screen";
import { oAuthProviders } from "@/lib/oauth";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Register",
  description: "Create a Lumina reader account.",
  path: "/register",
  noIndex: true,
});

export default function RegisterPage({ searchParams }: { searchParams: Promise<{ email?: string; next?: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-svh bg-muted" />}>
      <Register searchParams={searchParams} />
    </Suspense>
  );
}

async function Register({ searchParams }: { searchParams: Promise<{ email?: string; next?: string }> }) {
  const { email, next } = await searchParams;
  return <AuthStage mode="register" email={email ?? ""} next={next} oauth={oAuthProviders()} />;
}