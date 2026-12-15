"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useForm, useFormState, type Control, type FieldPath, type FieldPathByValue, type FieldValues } from "react-hook-form";
import { toast } from "sonner";

import { Button, LinkButton } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { registerUser } from "@/lib/actions";
import type { OAuthProviders } from "@/lib/oauth-flags";
import { credentialsSchema, registerSchema, type CredentialsInput, type RegisterInput } from "@/lib/schemas/auth";
import { HumanCheck } from "./human-check";

// new code
const fieldClass = "h-10 rounded-lg border-input bg-card px-3 text-sm shadow-none placeholder:text-muted-foreground md:text-sm";
const promoLines = ["Stories, quizzes, and audio in one reading desk.", "Writers file drafts. Readers keep what they finish.", "A calmer publication, on any screen."];

// Icon positions, as percentages of the square mesh
const spots = [
  { x: 16, y: 18, kind: "auto", tone: "poster" },
  { x: 50, y: 18, kind: "book", tone: "ink" },
  { x: 84, y: 18, kind: "pen", tone: "lemon" },
  { x: 16, y: 50, kind: "photo", tone: "ink" },
  { x: 50, y: 50, kind: "mark", tone: "ink" },
  { x: 84, y: 50, kind: "play", tone: "card" },
  { x: 16, y: 82, kind: "quote", tone: "primary" },
  { x: 50, y: 82, kind: "bookmark", tone: "ink" },
  { x: 84, y: 82, kind: "shield", tone: "poster" },
] as const;

type Spot = (typeof spots)[number];

// Connect each icon to its neighbours, including diagonals
const wires = spots.flatMap((from, index) =>
  spots.slice(index + 1).flatMap((to) => {
    const dx = Math.abs(from.x - to.x);
    const dy = Math.abs(from.y - to.y);
    return Math.max(dx, dy) <= 40 ? [[from, to] as const] : [];
  }),
);

function safeDestination(next?: string) {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/";
  try {
    const url = new URL(next, window.location.origin);
    return url.origin === window.location.origin ? `${url.pathname}${url.search}${url.hash}` : "/";
  } catch {
    return "/";
  }
}

export function AuthStage({ mode, next, email = "", oauth, errorCode }: { mode: "login" | "register"; next?: string; email?: string; oauth: OAuthProviders; errorCode?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(errorCode ? "That sign-in did not complete." : null);
  const [showPassword, setShowPassword] = useState(false);
  const [activeLine, setActiveLine] = useState(0);
  const [remember, setRemember] = useState(true);
  const [captcha, setCaptcha] = useState("");
  const carry = next ? `?next=${encodeURIComponent(next)}` : "";

  const loginForm = useForm<CredentialsInput>({ resolver: zodResolver(credentialsSchema), defaultValues: { email, password: "" } });
  const registerForm = useForm<RegisterInput>({ resolver: zodResolver(registerSchema), defaultValues: { name: "", email, password: "" } });
  const { isSubmitting: loginSubmitting } = useFormState({ control: loginForm.control });
  const { isSubmitting: registerSubmitting } = useFormState({ control: registerForm.control });

  useEffect(() => {
    if (mode !== "login") return;
    const savedEmail = window.localStorage.getItem("lumina-email");
    if (!email && savedEmail) loginForm.setValue("email", savedEmail);
  }, [email, loginForm, mode]);

  // activeLine is a dependency so that clicking a dot restarts the 4.2s timer
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => setActiveLine((current) => (current + 1) % promoLines.length), 4200);
    return () => window.clearTimeout(timer);
  }, [activeLine]);

  async function onLogin(values: CredentialsInput) {
    setError(null);
    try {
      if (remember) window.localStorage.setItem("lumina-email", values.email);
      else window.localStorage.removeItem("lumina-email");
      const result = await signIn("credentials", { ...values, redirect: false, callbackUrl: safeDestination(next ?? "/dashboard") });
      if (!result || result.error) {
        const message = result?.error === "rate_limited" ? "Too many sign-in attempts. Wait 15 minutes, or reset your password." : "Email or password is incorrect, or the account is unavailable.";
        setError(message);
        toast.error(message);
        return;
      }
      router.replace(safeDestination(next));
      router.refresh();
    } catch {
      setError("Unable to sign in right now. Please try again.");
      toast.error("Unable to sign in right now. Please try again.");
    }
  }

  async function onRegister(values: RegisterInput) {
    setError(null);
    try {
      const created = await registerUser({ ...values, captcha });
      if (!created.ok) {
        setError(created.error);
        toast.error(created.error);
        return;
      }
      const result = await signIn("credentials", { email: values.email, password: values.password, redirect: false, callbackUrl: safeDestination(next ?? "/dashboard") });
      if (result?.error) {
        toast.success("Account created. Please sign in to continue.");
        router.replace(`/login${carry}`);
      } else {
        toast.success("Welcome to Lumina");
        router.replace(safeDestination(next ?? "/dashboard"));
      }
      router.refresh();
    } catch {
      setError("Unable to create your account. Please try again.");
      toast.error("Unable to create your account. Please try again.");
    }
  }

  function startOAuth(provider: "google" | "github") {
    if (!oauth[provider]) {
      toast.error(`Add AUTH_${provider.toUpperCase()}_ID and AUTH_${provider.toUpperCase()}_SECRET in .env to enable this provider.`);
      return;
    }
    void signIn(provider, { callbackUrl: safeDestination(next ?? "/dashboard") });
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-muted px-3 py-4 sm:px-6 sm:py-8">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-[1.75rem] border border-foreground/10 bg-card shadow-[0_30px_36px_rgba(42,36,28,0.35)] lg:min-h-180 lg:grid-cols-2">
        <div className="flex flex-col px-5 py-6 sm:px-10 sm:py-8">
          <LinkButton href="/" variant="ghost" size="sm" className="self-start rounded-full text-muted-foreground"><ArrowLeft />Back to Lumina</LinkButton>
          <div className="mx-auto my-auto w-full max-w-sm py-6">
            <div className="flex justify-center"><Link href="/" aria-label="Lumina home" className="rounded-xl outline-none transition-transform hover:scale-105 focus-visible:ring-3 focus-visible:ring-ring/50"><LogoMark className="size-10" /></Link></div>
            <h1 className="mt-6 text-center font-sans text-3xl font-bold tracking-tight">{mode === "login" ? "Welcome to Lumina" : "Create your account"}</h1>
            <p className="mt-2 text-center text-sm text-muted-foreground">{mode === "login" ? "Sign in with Google, GitHub, or email." : "New accounts join as readers. An editor can open the writer desk later."}</p>

            <div className="mt-7 space-y-2">
              <OAuthButton label="Google" ready={oauth.google} onClick={() => startOAuth("google")}><GoogleMark /></OAuthButton>
              <OAuthButton label="GitHub" ready={oauth.github} onClick={() => startOAuth("github")}><GitHubMark /></OAuthButton>
            </div>

            <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wide text-muted-foreground"><span className="h-px flex-1 bg-foreground/10" /><span>or</span><span className="h-px flex-1 bg-foreground/10" /></div>

            {mode === "login" ? (
              <Form {...loginForm}>
                <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                  <AuthField label="Email" name="email" type="email" autoComplete="email" placeholder="you@lumina.dev" control={loginForm.control} />
                  <PasswordField show={showPassword} onToggle={() => setShowPassword((current) => !current)} control={loginForm.control} />
                  {error ? <FormError>{error}</FormError> : null}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-sm text-muted-foreground"><Checkbox isSelected={remember} onChange={setRemember} />Remember email</label>
                    <Link href="/forgot-password" className="text-sm font-medium text-primary hover:underline">Forgot password?</Link>
                  </div>
                  <Button type="submit" isDisabled={loginSubmitting} className="h-10 w-full rounded-lg bg-foreground text-sm font-medium text-background shadow-none hover:bg-foreground/85">{loginSubmitting ? "Signing in..." : "Continue"}</Button>
                </form>
              </Form>
            ) : (
              <Form {...registerForm}>
                <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-4">
                  <AuthField label="Name" name="name" type="text" autoComplete="name" placeholder="Your name" control={registerForm.control} />
                  <AuthField label="Email" name="email" type="email" autoComplete="email" placeholder="you@lumina.dev" control={registerForm.control} />
                  <PasswordField show={showPassword} onToggle={() => setShowPassword((current) => !current)} control={registerForm.control} autoComplete="new-password" placeholder="At least 8 characters" hint="Use 8 or more characters." />
                  <HumanCheck onToken={setCaptcha} />
                  {error ? <FormError>{error}</FormError> : null}
                  <Button type="submit" isDisabled={registerSubmitting} className="h-10 w-full rounded-lg bg-foreground text-sm font-medium text-background shadow-none hover:bg-foreground/85">{registerSubmitting ? "Creating account..." : "Create account"}</Button>
                </form>
              </Form>
            )}

            <p className="mt-4 text-center text-sm text-muted-foreground">
              {mode === "login" ? <>New here? <Link href={`/register${carry}`} className="font-medium text-primary hover:underline">Create an account</Link></> : <>Already reading? <Link href={`/login${carry}`} className="font-medium text-primary hover:underline">Sign in</Link></>}
            </p>
          </div>
        </div>

        <aside className="relative hidden flex-col bg-muted/40 px-6 py-8 sm:px-10 sm:py-10 lg:flex">
          <div className="text-center">
            <h2 className="font-sans text-2xl font-bold tracking-tight sm:text-[1.7rem]">Read, write, and keep.</h2>
            <p key={activeLine} className="mt-2 animate-in text-[11px] text-muted-foreground duration-500 fade-in">{promoLines[activeLine]}</p>
          </div>
          <div className="flex flex-1 items-center justify-center py-8">
            <AuthMesh />
          </div>
          <div className="flex justify-center gap-2">
            {promoLines.map((line, index) => (
              <button
                key={line}
                type="button"
                aria-label={`Show line ${index + 1}`}
                aria-current={index === activeLine}
                className={`h-1.5 cursor-pointer rounded-full transition-all ${index === activeLine ? "w-6 bg-primary" : "w-3 bg-foreground/20"}`}
                onClick={() => setActiveLine(index)}
              />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

function AuthMesh() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-sm" aria-hidden="true">
      <svg className="absolute inset-0 size-full" viewBox="0 0 100 100">
        {wires.map(([from, to], index) => (
          <g key={`${from.kind}-${to.kind}`}>
            <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} className="stroke-foreground/25" strokeWidth="0.25" strokeDasharray="0.8 1.1" />
            <line
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              className="stroke-primary motion-safe:animate-[auth-dash_1.8s_linear_infinite]"
              strokeWidth="0.9"
              strokeLinecap="round"
              strokeDasharray="4 28"
              style={{ animationDelay: `${index * 0.12}s` }}
            />
          </g>
        ))}
      </svg>
      {spots.map((spot) => (
        <div key={spot.kind} className="absolute" style={{ left: `${spot.x}%`, top: `${spot.y}%` }}>
          {spot.kind === "mark" ? (
            <LogoMark className="size-14 -translate-x-1/2 -translate-y-1/2 drop-shadow-sm" />
          ) : (
            <span className={`grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-xl border border-foreground/10 shadow-sm ${toneClass(spot.tone)}`}>
              <Mark kind={spot.kind} />
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function Mark({ kind }: { kind: Exclude<Spot["kind"], "mark"> }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {kind === "auto" && <path d="M9 18V7.5l10-2.2v10.5M9 18a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 0 1 4.8 0Zm10-2.2a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 0 1 4.8 0Z" />}
      {kind === "book" && <path d="M12 6.5c-2.4-1.2-5.2-1.2-8 0V18c2.8-1.2 5.6-1.2 8 0 2.4-1.2 5.2-1.2 8 0V6.5c-2.8-1.2-5.6-1.2-8 0V18" />}
      {kind === "pen" && <path d="M15 4.5 19.5 9l-11 11-5 .5.5-5L15 4.5Zm-2.2 2.2 4.5 4.5" />}
      {kind === "photo" && <path d="M4 5.5h16v13H4v-13Zm0 10 4.5-4 3.5 3 3-3.5 5 5" />}
      {kind === "play" && <path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor" stroke="none" />}
      {kind === "quote" && <path d="M5 7h5v6c0 2.5-1.4 4-4 4.5v-2c1.2-.4 1.8-1.2 1.8-2.5H5V7Zm9 0h5v6c0 2.5-1.4 4-4 4.5v-2c1.2-.4 1.8-1.2 1.8-2.5H14V7Z" fill="currentColor" stroke="none" />}
      {kind === "bookmark" && <path d="M7 4h10v16l-5-3-5 3V4Z" />}
      {kind === "shield" && <path d="M12 3.5 19 6.5V12c0 4-2.8 7-7 8.5C7.8 19 5 16 5 12V6.5l7-3ZM9 12l2 2 4-4" />}
    </svg>
  );
}

function toneClass(tone: Exclude<Spot, { kind: "mark" }>["tone"]) {
  if (tone === "poster") return "bg-poster text-[oklch(0.975_0.016_95)]";
  if (tone === "lemon") return "bg-lemon text-[oklch(0.22_0.02_55)]";
  if (tone === "primary") return "bg-primary text-primary-foreground";
  if (tone === "ink") return "bg-foreground text-background";
  return "bg-card text-foreground";
}

export function LogoMark({ className }: { className?: string }) {
  return <svg viewBox="0 0 32 32" className={className} aria-hidden="true"><rect width="32" height="32" rx="9" className="fill-background" /><path d="M8.4 7h5.4v12.2h8.8v5.4H8.4V7Z" className="fill-foreground" /><circle cx="25.6" cy="22.1" r="2.15" className="fill-primary" /></svg>;
}



function FormError({ children }: { children: ReactNode }) {
  return <p role="alert" className="flex items-center gap-2 text-sm text-destructive"><span aria-hidden="true" className="grid size-4 shrink-0 place-items-center rounded-full bg-destructive text-[10px] font-bold text-white">!</span>{children}</p>;
}

type AuthFieldProps<T extends FieldValues> = { label: string; name: FieldPath<T>; type?: string; autoComplete?: string; placeholder?: string; control: Control<T> };

function AuthField<T extends FieldValues>({ label, name, type = "text", autoComplete, placeholder, control }: AuthFieldProps<T>) {
  return <FormField control={control} name={name} render={({ field }) => <FormItem><FormLabel className="text-sm font-medium">{label}</FormLabel><FormControl><Input {...field} type={type} autoComplete={autoComplete} placeholder={placeholder} className={fieldClass} /></FormControl><FormMessage /></FormItem>} />;
}

type PasswordFieldProps<T extends FieldValues> = { show: boolean; onToggle: () => void; control: Control<T>; autoComplete?: string; placeholder?: string; hint?: string };

function PasswordField<T extends FieldValues>({ show, onToggle, control, autoComplete = "current-password", placeholder = "Enter your password", hint }: PasswordFieldProps<T>) {
  const passwordName = "password" as FieldPathByValue<T, string>;
  return <FormField control={control} name={passwordName} render={({ field }) => <FormItem><FormLabel className="text-sm font-medium">Password</FormLabel><div className="relative"><FormControl><Input {...field} type={show ? "text" : "password"} autoComplete={autoComplete} placeholder={placeholder} className={`${fieldClass} pr-10`} /></FormControl><button type="button" className="absolute right-1 top-1/2 -translate-y-1/2 rounded p-2 text-muted-foreground" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} onClick={onToggle}>{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div>{hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}<FormMessage /></FormItem>} />;
}

function OAuthButton({ label, ready, onClick, children }: {
    label: string; ready: boolean;
    onClick: () => void; children: ReactNode
}) {
    return (
        <button
        type="button"
        onClick={onClick}
        className="relative flex  h-10  w-full cursor-pointer items-center justify-center
        rounded-lg border border-input bg-card text-sm font-medium text-foreground transition
        hover:bg-muted"
        title={ready ? `Continue with ${label}` : `${label} is off until its keys are set` }
        >
            <span className="absolute left-3 grid size-5 place-items-center">{children}</span>
            Continue with {label}
        </button>
    );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"></path>
    <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1C3.4 21.3 7.4 24 12 24z"></path>
    <path fill="#FBBC05" d="M5.4 14.4A7.2 7.2 0 0 1 5 12c0-.8.1-1.6.4-2.4V6.5H1.4A12 12 0 0 0 0 12c0 1.9.5 3.8 1.4 5.5l4-3.1z"></path>
    <path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4C17.9 1.1 15.2 0 12 0 7.4 0 3.4 2.7 1.4 6.5l4 3.1C6.3 6.8 8.9 4.8 12 4.8z"></path>
</svg>
  )
}

function GitHubMark() {
  return <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.69c-2.78.6-3.37-1.18-3.37-1.18-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.35 1.09 2.92.83.09-.65.35-1.09.64-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02A9.58 9.58 0 0 1 12 6.8c.85 0 1.71.11 2.51.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.86V21c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" /></svg>;
}