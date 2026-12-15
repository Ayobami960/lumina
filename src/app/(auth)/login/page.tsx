import { Suspense } from "react";
import { AuthStage } from "@/components/login-screen";
import { oAuthProviders } from "@/lib/oauth";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Sign in",
  description: "Sign in to Lumina.",
  path: "/login",
  noIndex: true,
});

export default function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-svh bg-muted" />}>
      <Login searchParams={searchParams} />
    </Suspense>
  );
}

async function Login({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return <AuthStage mode="login" next={next} oauth={oAuthProviders()} errorCode={error} />;
}