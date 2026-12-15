import { Suspense } from "react";
import { NewsletterForm } from "@/components/newsletter-form";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
    title: "Newsletter",
    description: "The best of Lumina, once a week Picked by the editors.",
    path: "/newsletter",
});


const notices: Record<string, string> = {
    unsubscribed: "You are unsubscribed. No more emails from us. You can come back anytime below",
    invalid: "That unsubscribe link did not check not. Use the link from your latest email, or contact us.",
};


export default function NewsletterPage({ searchParams} : { searchParams: Promise<{ status?: string}>}) {
    return (
        <div className="mx-auto max-w-2x1 px-4 py-16 text-center sm:px-6 sm:py-20">
            <p className="text-xs font-semibold tracking-[0.22em] text-primary uppercase">Newsletter</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-balance sm:text-5xl">
                The best of Lumina, once a week
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-lg text-muted-foreground">
                Every Friday, the editors pick the five stories worth finishing. One email, no
                tracking pixels, one-click unsubscribed.
            </p>
            <Suspense fallback={null}>
                <Notice searchParams={searchParams}/>
            </Suspense>
            <NewsletterForm source="newsletter-page" />
            <ul className="mx-auto mt-10 grid  max-w-lg gap-3 text-left text-sm
            text-muted-foreground sm:grid-cols-3">
                <li className="rounded-2xl border bg-card p-4">
                    <span className="block font-semibold text-foreground">5 stories</span>
                    The week&apos;s most-read and editors&apos; picks.
                </li>
                <li className="rounded-2xl border bg-card p-4">
                    <span className="block font-semibold text-foreground">Every Friday</span>
                    Short enough to read with coffee.
                </li>
                <li className="rounded-2xl border bg-card p-4">
                    <span className="block font-semibold text-foreground">Free</span>
                    No account needed to subscribe
                </li>
            </ul>
        </div>
    );
}


async function Notice({ searchParams } : {searchParams: Promise<{status?: string}>}) {
    const { status } = await searchParams;
    const notice = status ? notices[status] : undefined;
    if (!notice) return null;
    return (
        <p role="status" className="mx-auto mt-6 max-w-md rounded-xl border bg-muted px-4 py-3 text-sm">
            {notice}
        </p>
    )
}