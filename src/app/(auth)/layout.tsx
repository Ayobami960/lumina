import { redirect } from "next/navigation";
import { Suspense } from "react";
import { currentUser } from "@/lib/auth-guards";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense>
      <Gate>{children}</Gate>
    </Suspense>
  );
}

async function Gate({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (user) {
    redirect(user.role === "ADMIN" ? "/admin" : user.role === "WRITER" ? "/writer" : "/dashboard");
  }
  return children;
}