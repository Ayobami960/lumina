import { Suspense } from "react";
import { ResetPasswordScreen } from "@/components/password-recovery";
import { pageMetadata} from "@/lib/seo";

export const metadata = pageMetadata({
    title: "Reset password",
    description: "Choose a new Lumina password",
    path: "/reset-password",
    noIndex: true,
});


export default function ResetPasswordPage({ searchParams }: { searchParams: Promise<{token?: string}>}) {
    return (
        <Suspense fallback={<div className="min-h-svh bg-muted"/>}>
            <Reset searchParams={searchParams}/>
        </Suspense>
    );
}


async function Reset({searchParams } : { searchParams: Promise<{token?: string}>}) {
    const { token } = await searchParams;
    return <ResetPasswordScreen token={token ?? ""}/>;
}