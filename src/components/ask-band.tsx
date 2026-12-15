import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { ArchiveField } from "./archive-field";
import { Reveal } from "./reveal";

const prompts = ["Where should I start?", "Explain local-first in a minute",
"What changed in AI writing tools?", "Best stories on design system."];



export function AskBand({ storyCount, topic, picks}: { storyCount: number; topic: string;
    picks: { title: string; slug: string} [] }) {
        return (
            <section
            aria-labelledby="ask-heading"
            className="relative isolate mt-16 overflow-hidden rounded-[2rem] bg-neutral-950
            text-white"
            style={{
                backgroundImage: `radial-gradient(70% 90% at 75% 40%, rgba(192, 107, 61, 0.55), transparent 60%),
                radial-gradient(60% 70% at 20% 90%, rgba(70,40,64,0.7), transparent 65%)`,
            }}
            >
                <ArchiveField/>
            <div className="absolute inset-0 bg-linear-to-r form-black/65 via-black/25 to-transparent"/>

            <div className="relative grid gap-10 px-4 py-14 sm:px-12 sm:py-16
            lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:px-16 lg:py-20">
                <Reveal>
                    <p className="inline-flex items-center gap-2 rounded-full border border-white/20
                    bg-white/10 px-3 py-1 text-xs font-semibold tracking-[0.16rem] uppercase
                    backdrop-blur-md">
                        <Sparkles className="size-3.5 text-[#f2a877]"/>
                        Ask Lumina
                    </p>
                    <h2 id="ask-heading" className="mt-5 max-w-[14ch] text-4xl leading-[1.04]
                    font-semibold tracking-[-0.03em] text-balance sm:text-5xl lg:text-6xl">
                        Ask the archive <span className="text-[#f2a877] italic">anything</span>
                    </h2>
                    <p className="mt-5 max-w-md text-base leading-relaxed text-white/75">
                    The assistant has read all {storyCount} stories on Lumina. Ask a question and it 
                    answer with links, so you can go deeper in seconds.
                    </p>
                    <div className="mt-7 flex flex-wrap gap-2">
                        {prompts.map((prompt) => (
                            <Link
                            key={prompt}
                            href={`/chat?ask=${encodeURIComponent(prompt)}`}
                            className="rounded-full border border-white/20 bg-white/8 px-3.5 py-2 text-sm text-white/85 backdrop-blur-md 
                            transition duration-500 ease-out-expo hover:translate-y-0.5 hover:border-white/40 hover:bg-white/15
                            hover:text-white"
                            >
                            {prompt}
                            </Link>
                        ))}
                    </div>
                    <Link href="/chat"
                    className="group/cta mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-white
                    pr-2 pl-5 text-sm font-semibold text-neutral-950 transition duration-500 
                    ease-out-expo hover:bg-primary hover:text-primary-foreground"
                    >
                    Open Ask Lumina
                    <span className="grid size-8 place-items-center rounded-full bg-neutral-950
                    text-white transition duration-500 ease-out-expo group-hover/cta:bg-white
                    group-hover/cta:text-primary">
                        <ArrowRight className="size-4 transition-transform duration-500 ease-out-expo
                        group-hover/cta:-rotate-45"/>
                    </span>
                    </Link>
                </Reveal>



                <Reveal delay={150} className="hidden lg:block">
                    <div className="ml-auto max-w-sm rounded-[1.4rem]  border border-white/15
                    bg-black/30 p-4 shadow-2xl backdrop-blur-xl">
                        <div className="flex items-center gap-2 border-b border-white/10 pb-3 text-xs
                        text-white/60">
                            <span className="size-2 rounded-full bg-emerald-400
                            shadow-[0_0_12px_rgba(52,211,153,0.8)]"/>
                            Lumina assistant
                        </div>
                        <div className="mt-4 space-y-3 text-sm">
                            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-white
                            px-3.5 py-2 text-neutral-950">Where should i start if I like {topic === topic.toUpperCase() ? topic : topic.toLowerCase()}?</p>
                            <div className="w-fit max-w-[90%] rounded-2xl rounded-bl-md border border-white/18 bg-white/10 px-3.5 py-2.5 leading-relaxed
                            text-white/90">
                                Start with{" "}
                                {picks.map((pick, index) => (
                                    <span key={pick.slug}>
                                        {index > 0 ? ", then" : ""}
                                        <Link href={`/article/${pick.slug}`} className="font-semibold
                                        text-[#f2a877] hover:underline">
                                        {pick.title}
                                        </Link>
                                    </span>
                                ))}
                                .
                            </div>
                            <div className="flex w-fit items-center gap-1 rounded-full border
                            border-white/10 bg-white/10 px-3 py-2" aria-hidden>
                                {[0, 1, 2].map((dot) => (
                                <span key={dot} className="size-1.5 animate-pulse rounded-full bg-white/70"
                                style={{ animationDelay: `${dot * 180}ms`}}/>
                                ))}
                            </div>
                        </div>
                    </div>
                </Reveal>
            </div>

            </section>
        )
    }