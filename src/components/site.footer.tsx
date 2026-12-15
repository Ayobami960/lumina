import { MailCheck, Sparkles, Undo2, User2} from "lucide-react";
import Link from "next/link"
import { BackToTop} from "@/components/back-to-top";
import { Logo} from "@/components/logo";
import { NewsletterForm } from "./newsletter-form";
import { getCategories, getSettings } from "@/lib/queries";


export async function SiteFooter () {
    const [settings, categories] = await Promise.all([getSettings(), getCategories()]);
    const columns = [
        { title: "Read", links: [{ href: "/", label: "Home"}, { href: "/articles", label: "Articles"}, { href: "/authors", label: "Writers"},
            { href: "/about", label: "About"}, { href: "/search", label: "Search"}
        ]},
        { title: "Sections", links: categories.map((category) => ({ href: `/category/${category.slug}`, label: category.name}))},
        { title: "Account", links: [{ href: "/login", label: "Sign in"}, { href: "/newsletter", label: "Newsletter"}]},
        { title: "Help", links: [{ href: "/chat", label: "Ask Lumina"}, { href: "/contact", label: "Contact"}, { href: "/privacy", label: "Privacy" }, {href: "/terms", label: "Terms"}, {href: "/feed.xml", label: "RSS"},]}
    ];

    const perks = [
        { icon: MailCheck, title: "Once a week", body: "One email with the stories worth finishing. No daily noise." },
        { icon: Sparkles, title: "Picked by editors.", body: "The best of  engineering, design, product, and AI."},
        { icon: Undo2, title: "Leave anytime", body: "Every email has a one-click unsubscribe link."}
    ]

    return (
        <footer id="footer" className="overflow-hidden pt-10 pb-6">
            <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:max-w-7xl">
                <section className="relative overflow-hidden rounded-3xl border border-border
                bg-[color-mix(in_oklab,var(--orbit)_28%,var(--card))] px-5 py-8 sm:px-8 sm:py-10">
                    <svg className="pointer-events-none absolute inset-0 h-full w-full text-primary/20"
                    viewBox="0 0  800 520" preserveAspectRatio="none" aria-hidden>
                        <path d="MD 70C140 20 220 140 360 805560 10 800 90" fill="none" stroke="currentColor" strokeWidth="1.25"/>
                        <path d="MD 13DC150 80 240 190 380 1405580 70 800 150" fill="none" stroke="currentColor" strokeWidth="1.25"/>
                        <path d="MD 190C160 140 250 400 2005600 130 800 210" fill="none" stroke="currentColor" strokeWidth="1.25"/>
                        <path d="MD 250C170 200 260 310 420 2605620 190 800 270" fill="none" stroke="currentColor" strokeWidth="1.25"/>
                        <path d="MD 310C180 260 270 370 440 3205640 250 800 350" fill="none" stroke="currentColor" strokeWidth="1.25"/>
                    </svg>
                    <div className="relative mx-auto mt-3 max-w-xl text-center">
                        <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                            The best of {settings.siteName}, <span className="text-primary">once a week</span>
                        </h2>
                        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                            {settings.tagline}
                        </p>
                        <NewsletterForm id="footer-email"/>
                        <p className="mt-3 text-xs text-muted-foreground">
                            Want saves, reading history, and Quiz scores{" "}
                            <Link href="/register" className="font-medium text-foreground">
                            Create a free account
                            </Link>
                        </p>
                    </div>
                    <div className="relative mt-10 grid gap-3 sm:grid-cols-3">
                        {perks.map((perk) => (
                            <div key={perk.title} className="rounded-xl border border-border bg-card p-4 shadow-sm">
                                <p className="flex items-center gap-2 text-sm font-semibold">
                                    <span className="grid size-8 place-items-center rounded-full bg-primary/10
                                    text-primary">
                                        <perk.icon className="size-4" aria-hidden/>
                                    </span>
                                    {perk.title}
                                </p>
                                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                                    {perk.body}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>
                <div className="mt-4 rounded-3xl border border-border bg-card px-6 py-8
                shadow-[0_16px_40px_-18px_rgba(12,12,14,0.45)] sm:px-10 sm:py-10">
                    <div className="grid gap10 lg:grid-cols-[minmax(0, 16rem)_1fr] lg:gap-16">
                        <div>
                            <Logo/>
                            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
                                {settings.description}
                            </p>
                        </div>
                        <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
                            {columns.map((column) => (
                                <div key={column.title}>
                                    <p className="text-sm font-semibold">{column.title}</p>
                                    <ul className="mt-3 space-y-2 text-sm">
                                        {column.links.map((link) => (
                                            <li key={link.href}>
                                                <Link href={link.href} className="text-muted-foreground transition
                                                hover:text-foreground">
                                                {link.label}
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-sm text-muted-foreground">
                        <p> 2026 {settings.siteName}. All rights reserved</p>
                        <BackToTop/>
                    </div>
                </div>
                <p aria-hidden className="pointer-events-none mt-2 text-center
                text-[clamp(4.5rem,16vw,11rem)] leading-none font-bold tracking-tight
                text-foreground/5 select-none">
                    {settings.siteName}
                </p>
            </div>
        </footer>
    )
}