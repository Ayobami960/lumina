import Link from "next/link";
import type { ReactNode } from "react";

export type LegalSection = { id: string; title: string; body: ReactNode};

export function LegalPage({ eyebrow, title, updated, intro, sections} : {eyebrow: string; title: string; updated:
 string; intro: ReactNode;  sections:  LegalSection[]}) {
    return (
        <div className="mx-auto grid w-full max-w-4xl gap-10 px-4 py-10 sm:px-6
        lg:grid-cols-[14rem_1fr] lg:py-14">
            <nav aria-label="On this page" className="hidden lg:block">
                <div className="sticky top-24">
                    <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        On this page
                    </p>
                    <ul className="mt-3 space-y-2 text-sm">
                        {sections.map((section) => (
                            <li key={section.id} className="text-muted-foreground transition-colors
                            hover:text-foreground">
                                {section.title}
                            </li>
                        ))}
                    </ul>
                </div>
            </nav>
            <article className="max-w-3xl">
                <p className="text-sm font-medium text-primary">{eyebrow}</p>
                <h1 className="mt-2 font-sans text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
                <p className="mt-3 text-sm text-muted-foreground">Last updated {updated}</p>
                <div className="mt-6 text-base leading-relaxed text-muted-foreground">{intro}</div>
                <div className="mt-10 space-y-10">
                    {sections.map((section) => (
                        <section key={section.id} id={section.id} className="scroll-mt-24">
                            <h2 className="text-xl font-semibold text-foreground">{section.title}</h2>
                            <div className="mt-5 space-y-3 text-[0.95rem] leading-relaxed
                            text-muted-foreground [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
                                {section.body}
                            </div>
                        </section>
                    ))}
                    <p className="mt-12 rounded-2x1 border border-border bg-card p-5 text-sm
                    text-muted-foreground">
                        Question about this page?{" "}
                        <Link href="/contact" className="font-medium text-primary hover:underline">
                            Write to the desk
                        </Link>
                    </p>
                </div>
            </article>
        </div>
    )
}