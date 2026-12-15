import { ForgotPasswordScreen} from "@/components/password-recovery";
import {emailReady } from "@/lib/email";
import { pageMetadata} from "@/lib/seo";

export const metadata = pageMetadata({
    title: "Forgot password",
    description: "Get a link to reset your Lumina password.",
    path: "/forget-password",
    noIndex: true,
});

export default function ForgotPasswordPage() {
    return <ForgotPasswordScreen emailLive={emailReady()}/>
}


