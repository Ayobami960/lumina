"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Eye, EyeOff, MailCheck, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { HumanCheck } from "./human-check";
import { LogoMark } from "./login-screen";
import { Button } from "./ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "./ui/form";
import { Input } from "./ui/input";
import { requestPasswordReset, resetPassword } from "@/lib/account-actions";
import { forgotSchema, resetSchema, type ForgotInput, type ResetInput } from "@/lib/schemas/auth";
import { useForm, useFormState } from "react-hook-form";


const fieldClass = "h-10 rounded-lg border-input bg-card px-3 text-sm shadow-none placeholder:text-muted-foreground md:text-sm";
const submitClass = "h-10 w-full rounded-lg ng-foreground text-sm font-medium text-background shadow-none hover:bg-foreground/85";

function RecoverShell({ title, description, children }: {
    title: string; description: string;
    children: ReactNode
}) {
    return (
        <div className="flex min-h-svh items-center justify-center bg-muted px-3 py-4 sm:px-6
        sm:py-8">
            <div className="w-full max-w-md animate-in rounded-[1.75rem] border
            border-foreground/10 bg-card px-5 py-6 shadow-[0_30px_80px_-36px_rgba(42,36,28,0.35)]
            duration-700 fade-in sm:px-10 sm:py-8">
                <Button variant="ghost" size="sm" className="mt-2 rounded-2xl
                text-muted-foreground">
                    <Link href="/login" className="flex items-center gap-2">
                        <ArrowLeft />
                        Back to sign in
                    </Link>
                </Button>
                <div className="mt-4 flex justify-center">
                    <Link href="/" aria-label="Lumina home" className="rounded-xl transition-transform
                    outline-none hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring/50">
                        <LogoMark className="size-10" />
                    </Link>
                </div>
                <h1 className="mt-6 text-center font-sans text-3xl font-bold tracking-tight">{title}</h1>
                <p className="mt-2 text-center text-sm text-muted-foreground">{description}</p>
                <div className="mt-7">{children}</div>
            </div>
        </div>
    )
}

function Notice({ icon, children }: { icon: ReactNode; children: ReactNode }) {
    return (
        <div className="flex gap-3 rounded-xl border border-foreground/10 bg-muted/50 p-4
        text-sm">
            <span className="mt-0.5 text-primary [&_svg]:size-5">{icon}</span>
            <div className="space-y-2 text-muted-foreground">{children}</div>
        </div>
    );
}

export function ForgotPasswordScreen({ emailLive }: { emailLive: boolean }) {
    const [sentTo, setSentTo] = useState<string | null>(null);
    const [captcha, setCaptcha] = useState("");
    const form = useForm<ForgotInput>({
        resolver: zodResolver(forgotSchema), defaultValues: {
            email: ""
        }
    });
    const { isSubmitting } = useFormState({ control: form.control });

    async function onSubmit(values: ForgotInput) {
        const result = await requestPasswordReset({ ...values, captcha });
        if (!result.ok) {
            toast.error(result.error);
            form.setError("email", { message: result.error });
            return;
        }
        setSentTo(values.email);
    }

    return (
        <RecoverShell title="Forgot your password?" description="Enter the email you sign in with
        and we will send a link to choose a new one">
            {sentTo ? (
                <Notice icon={<MailCheck />}>
                    <p>
                        If an account exists for <span className="font-medium text-foreground">{sentTo}</span>,
                        a reset link is no its way. It works once and expires in one hour</p>
                    {emailLive ? null : <p>Email delivery is not configured yet, so the link was
                        printed in the server console instead.</p>}
                    <button type="button" className="font-medium text-primary hover:underline"
                        onClick={() => setSentTo(null)}>
                        Use a different email
                    </button>
                </Notice>

            ) : (
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-sm font-medium">Email</FormLabel>
                                    <FormControl>
                                        <Input {...field} type="email" autoComplete="email" placeholder="you@lumina.dev" className={fieldClass} />
                                    </FormControl>
                                </FormItem>
                            )}
                        />

                        <HumanCheck onToken={setCaptcha} />
                        <Button type="submit" className={submitClass} isDisabled={isSubmitting}>
                            {isSubmitting ? "Sending" : "Send reset link"}
                        </Button>
                    </form>
                </Form>
            )}
        </RecoverShell>
    );

}

export function ResetPasswordScreen({ token }: { token: string }) {
    const [done, setDone] = useState(false);
    const [show, setShow] = useState(false);
    const [failure, setFailure] = useState<string | null>(null);
    const form = useForm<ResetInput>({
        resolver: zodResolver(resetSchema), defaultValues: {
            token, password: "", confirm: ""
        }
    });
    const { isSubmitting } = useFormState({ control: form.control });

    async function onSubmit(values: ResetInput) {
        setFailure(null);
        const result = await resetPassword(values);
        if (!result.ok) {
            toast.error(result.error);
            setFailure(result.error);
            return;
        }
        toast.success("Password updated");
        setDone(true);
    }

    if (!token) {
        return (
            <RecoverShell title="This link is incomplete" description="Open the full link from your email, or ask for a new one.">
                <Button className={submitClass}>
                    <Link href="/forget-password">Send a new link</Link>
                </Button>
            </RecoverShell>
        );
    }

    return (
        <RecoverShell title={done ? "Password updated" : "Choose a new password"} description={
            done ? "You can sign in with your new password now." : "Use 8 or more characters. You will sign in with it next time."}>
            {done ? (
                <div>
                    <Notice icon={<ShieldCheck />}>
                        <p>Your old password no longer wors. The reset link has beed used up.</p>
                    </Notice>
                    <Button className={submitClass}>
                        <Link href="/login">Sign in</Link>
                    </Button>
                </div>
            ) : (
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        {(["password", "confirm"] as const).map((name) => (
                            <FormField
                                key={name}
                                control={form.control}
                                name={name}
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="tet-sm font-medium">
                                            {name === "password" ? "New password" : "Confirm password"}
                                        </FormLabel>
                                        <div className="relative">
                                            <FormControl>
                                                <Input {...field} type={show ? "text" : "password"} autoComplete="new-password" placeholder="---------" className={`${fieldClass}`} />
                                            </FormControl>
                                            {name === "password" ? (
                                                <button type="button" className="absolute top-1/2 right-3
                                                -translate-y-1/2 cursor-pointer text-muted-foreground"
                                                aria-label={
                                                    show ? "Hide password" : "Show password" }
                                                    onClick={() => setShow((
                                                        current) => !current)}
                                                    >
                                                    {show ? <EyeOff className="size-4"/> : <Eye className="size-4"/>}
                                                </button>
                                            ): null}
                                        </div>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />
                        ))}
                        {failure ? (
                            <p className="text-sm text-destructive">
                                {failure}{" "}
                                <Link href="/forget-password" className="font-medium underline">
                                    Get a new link
                                </Link>
                            </p>
                        ): null}
                        <Button type="submit" className={submitClass} isDisabled={isSubmitting}>
                            {isSubmitting ? "Saving" : "Save new password"}
                        </Button>
                    </form>
                </Form>
            )}
        </RecoverShell>
    )
}