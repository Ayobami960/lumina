"use client";

import { format } from "date-fns";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties} from "react";

import type { ArticleCardData } from "@/types";
import { ContentImage } from "./content-image";

const slideMs = 7000;
const transitionMs = 1400;
const reducedQuery = "(prefers-reduced-motion: reduce)";


function subscribeReduced(onChange: () => void) {
    const media = window.matchMedia(reducedQuery);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
}

function pad(value: number) {
    return String(value).padStart(2, "0");
}

export function HeroCarousel({ articles}: {articles: ArticleCardData[]}) {
    const [index, setIndex] = useState(0);
    const [previous, setPrevious] = useState(-1);
    const [playing, setPlaying] = useState(true);
    const [hovered, setHovered] = useState(false);
    const [focused, setFocused] = useState(false);
    const [onscreen, setOnscreen] = useState(true);
    const [pageVisible, setPageVisible] = useState(true);
    const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(reducedQuery).matches, () => false);
    const root = useRef<HTMLElement>(null);
    const touchX = useRef<number | null>(null);
    const transitionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const count = articles.length;
    const running = count > 1 && playing && !reduced && !hovered && !focused && onscreen && pageVisible;

    useEffect(() => {
        const node = root.current;
        if (!node) return;
        const observer = new IntersectionObserver(([entry]) => setOnscreen(Boolean(entry?.isIntersecting)), { threshold: 0.25 });
        observer.observe(node);
        const onVisibility = () => setPageVisible(!document.hidden);
        document.addEventListener("visibilitychange", onVisibility);
        return () => {
            observer.disconnect();
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, [])

    // Remove the outgoing slide after its opacity transition has completed.
    // Clearing the timer prevents stale transitions when users navigate quickly.
    useEffect(() => {
        return () => {
            if (transitionTimer.current !== null) {
                clearTimeout(transitionTimer.current);
            }
        };
    }, []);

    if (!count) return null;

    function go(next: number) {
        const target = (next + count) % count;
        if (target === index) return;
        if (transitionTimer.current !== null) {
            clearTimeout(transitionTimer.current);
        }

        setPrevious(index);
        setIndex(target);

        transitionTimer.current = setTimeout(() => {
            setPrevious(-1);
            transitionTimer.current = null;
        }, reduced ? 0 : transitionMs);
    }

    const progressStyle = { "--hero-duration": `${slideMs}ms`, animationPlayState: running ? "running" : "paused"} as CSSProperties;
    const toggleLabel = playing ? "Pause slideshow" : "Play slideshow";

    return (
        <section
        ref={root}
        className="relative isolate h-[min(84svh,44rem)] min-h-136 overflow-hidden
        rounded-[2rem] bg-neutral-950 text-white shadow-[0_40px_120px_-60px_rgba(20,12,6,0.65)]
        sm:h-[min(80svh,44rem)] lg:min-h-144"
        aria-roledescription="carousel"
        aria-label="Featured stories"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
        }}
        onKeyDown={(event) => {
            if (event.key === "ArrowLeft") go(index - 1);
            if (event.key === "ArrowRight") go(index + 1);
        }}
        onTouchStart={(event) => {
            touchX.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
            if (touchX.current == null) return;
            const dx = (event.changedTouches[0]?.clientX ?? touchX.current) - touchX.current;
            touchX.current = null;
            if (Math.abs(dx) >= 48) go(index + (dx < 0 ? 1 : -1));
        }}
        >
            <p className="sr-only" aria-live={running ? "off" : "polite"}>
                Story {index + 1} of {count}: {articles[index]?.title}
            </p>

            {articles.map((article, slideIndex) => (
                <Slide key={article.id} article={article} position={slideIndex} total={count} state={
                    slideIndex === index ? "active" : slideIndex === previous ? "previous" : "idle"
                }/>
            ))}

            {count > 1 ? (
                <>
                <div className="absolute inset-x-5 top-5 z-10 flex items-center gap-3 sm:inset-x-8
                sm:top-7 lg:hidden">
                    <div className="flex flex-1 gap-1.5">
                        {articles.map((article, dot) => (
                         <button key={article.id} type="button" onClick={() => go(dot)}
                         aria-label={
                            `Show story ${dot + 1}: ${article.title}`} aria-current={dot === index ? "true" : undefined}
                            className="group/seg relative h-6 flex-1 cursor-pointer">
                                <span className="absolute inset-x-0 top-1/2 h-0.75 -translate-y-1/2
                                overflow-hidden rounded-full bg-white/25 transition-colors
                                group-hover/seg:bg-white/40">
                                    {dot < index ? <span className="absolute inset-0 bg-white"></span> : null}
                                    {dot === index ? reduced ? <span className="absolute inset-0 bg-white"/> : <span key={`${index}-seg`} className="hero-progress absolute inset-0 bg-white"/> : null }
                                </span>
                         </button>   
                        ))}
                    </div>
                    {reduced ? null : (
                        <ControlButton label={toggleLabel} onClick={() => setPlaying((value) => !value)}>
                            {playing ? <Pause/> : <Play/>}
                        </ControlButton>
                    )}
                </div>

                <div className="absolute right-0 bottom-8 z-30 hidden gap-3 sm:flex lg:hidden">
                    <ControlButton label="Previous story" onClick={() => go(index - 1)}>
                        <ChevronLeft/>
                    </ControlButton>
                    <ControlButton label="Next story" onClick={() => go(index + 1)}>
                        <ChevronRight/>
                    </ControlButton>
                </div>

                <aside className="absolute right-6 bottom-6 z-30 hidden w-86
                rounded-[1.6rem] border border-white/15 bg-black/35 p-2 shadow-2xl backdrop-blur-xl
                lg:block xl:right-8 xl:bottom-8" aria-label="Featured story list">
                    <div className="flex items-center justify-between gap-2 px-3 pt-1.5 pb-2.5">
                        <p className="text-[11px] font-semibold tracking-[0.2em] text-white/65 uppercase">Featured</p>
                        <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs text-white/70 tabular-nums">
                                {pad(index + 1)} / {pad(count)}
                            </span>
                            <ControlButton label="Previous story" onClick={() => go(index - 1)} small>
                        <ChevronLeft/>
                    </ControlButton>
                    <ControlButton label="Next story" onClick={() => go(index + 1)} small>
                        <ChevronRight/>
                    </ControlButton>

                    {reduced ? null : (
                        <ControlButton label={toggleLabel} onClick={() => setPlaying((value) => !value)} small>
                        {playing ? <Pause/> : <Play/>}
                        </ControlButton>
                    )}
                        </div>
                    </div>
                    <ol className="space-y-1">
                        {articles.map((article, item) => {
                            const current = item === index;
                            return (
                                <li key={article.id}>
                                    <button
                                    type="button"
                                    onClick={() => go(item)}
                                    aria-current={current ? "true" : undefined}
                                    className={`group/item relative flex w-full cursor-pointer items-center
                                        gap-3 overflow-hidden rounded-2xl p-2 text-left transition-colors
                                        duration-500 ${current ? "bg-white/14" : "hover:bg-white/8"}`}
                                    >
                                        <span  className="relative size-14 shrink-0 overflow-hidden rounded-xl
                                        bg-white/10">
                                            <ContentImage src={article.coverImage} alt="" fill sizes="56px" className={
                                                `object-cover transition duration-700 ease-out-expo ${current ?
                                            "scale-100" : "scale-110 opacity-70 group-hover/item:scale-100 group-hover/item:opacity-100"}`
                                            }/>
                                        </span>
                                        <span className="min-w-0">
                                            <span className="block text-[10.5px] font-semibold tracking-[0.16em]
                                            text-white/55 uppercase">
                                                {pad(item + 1)} - {article.categoryName}
                                            </span>
                                            <span className={`mt-0.5 line-clamp-2 block text-sm leading-snug
                                                font-medium transition-colors ${current ? "text-white" : "text-white/70 group-hover/item:text-white"}`}>
                                                    {article.title}
                                            </span>
                                            { current ? (
                                                <span className="absolute inset-x-3 bottom-1 h-0.5 overflow-hidden
                                                rounded-full bg-white/15">
                                                    {reduced ? <span className="absolute inset-x-3  bottom-1"/>: <span 
                                                    key={`${index}-rail`}
                                                    className="hero-progress absolute inset-0 bg-white"
                                                    style={progressStyle} onAnimationEnd={() => go(index + 1)} 
                                                    />}
                                                </span>
                                            ): null}
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ol>
                </aside>
                </>
            ): null}

        </section>
    )

    
}

function ControlButton({ label, onClick, small = false, children}: { label: string; 
    onClick: () => void; small?: boolean; children: React.ReactNode}){
        return (
            <button
            type="button"
            aria-label={label}
            title={label}
            onClick={onClick}
            className={`grid shrink-0 cursor-pointer place-items-center rounded-full border
                border-white/20 bg-white/10 text-white backdrop-blur-md transition duration-300
                hover:border-white/40 hover:bg-white/20 focus-visible:outline-none ${small ? "size-7 [&_svg]:size-3.5" : 
                "size-9 [&_svg]:size-4"}`}
            >
                {children}
            </button>
        )
}

function Slide({ article, position, total, state} : { article: ArticleCardData; position: number; total: number; state: "active" | "previous" | "idle"}) {
    const active = state === "active";
    const words = article.title.split(" ");
    const accent = words.length > 3 ? 1 : -1;
    const Title = active ? "h1" : "p";
    const href = `/article/${article.slug}`;

    return (
        <article
        className={`hero-slide absolute inset-0 ${active
            ? "z-20 opacity-100 transition-opacity duration-1400 ease-cinema"
            : state === "previous"
                ? "pointer-events-none z-10 opacity-0 transition-opacity duration-1400 ease-cinema"
                : "invisible pointer-events-none z-0 opacity-0"}`}
            data-active={active}
            aria-roledescription="slide"
            aria-label={` ${position + 1} of ${total}`}
            inert={active ? undefined : true}
        >
            <div className="hero-parallax absolute inset-x-0 top-[-14%] bottom-0">
                <div className="hero-zoom absolute inset-0 will-change-transform">
                    <ContentImage
                    src={article.coverImage}
                    alt=""
                    fill
                    preload={position === 0}
                    sizes="(min-width: 1280px) 1280px, 100vw"
                    className="object-cover"
                    />
                </div>
            </div>
            <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/35 to-black/10"/>
            <div className="absolute inset-0 bg-linear-to-r from-black/70 via-black/20 to-transparent"/>
            <div className="absolute inset-0 
            bg-[radial-gradient(120%_80%_at_0%_100%,rgba(192,10,61,0.28),transparent_55%)]"/>

            <div className="relative z-10 flex h-full flex-col justify-end px-6 pt-20 pb-8 sm:px-12
            sm:pb-12 lg:pr-[26rem] lg:pb-14 xl:px-16 xl:pr-112">
                <div className="hero-rise flex flex-wrap items-center gap-2.5" style={{ "--d": "0.12s"} as CSSProperties}>
                    <Link href={`/category/${article.categorySlug}`} className="rounded-full bg-primary
                    px-3 py-1 text-[11px] font-semibold tracking-[0.14rem] text-primary-foreground uppercase transition hover:brightness-110 ">
                        {article.categoryName}
                    </Link>
                    <span className="text-xs font-medium tracking-[0.14em] text-white/70 uppercase">
                    Featured story
                    </span>
                </div>
                <Title className="mt-5 max-w-[18ch] text-[2.5rem] leading-[1.02] font-semibold
                tracking-[-0.035em] text-balance sm:text-6xl lg:text-[4.25rem]">
                    <Link href={href} className="outline-none focus-within:underline">
                    {words.map((word, wordIndex) => (
                        <span key={`${word}-${wordIndex}`}>
                            <span className="hero-word inline-block overflow-hidden pb-[0.1em] align-bottom mb-[-0.1em]">
                                <span className={`inline-block ${wordIndex === accent ? "text-[#f2a877] italic" : ""}`}
                                style={{ "--i": wordIndex } as CSSProperties}>
                                    {word}
                                </span>
                            </span>
                            {wordIndex < words.length - 1 ? " " : ""}
                        </span>
                    ))}
                    </Link>
                </Title>

                <p className="hero-rise mt-5 line-clamp-3 max-w-xl text-[15px] leading-relaxed
                text-white/80 sm:text-lg" style={{ "--d" : "0.55s"} as CSSProperties}>
                    {article.excerpt}
                </p>

                <div className="hero-rise mt-7 flex flex-wrap items-center gap-x-5 gap-y-3" style={{
                    "--d": "0.7s" } as CSSProperties}>
                        <Link href={href} className="group/cta inline-flex h-12 items-center gap-2
                        rounded-full bg-white pr-2 pl-5 text-sm font-semibold text-neutral-950
                        shadow-lg transition duration-500 ease-out-expo hover:bg-primary
                        hover:text-primary-foreground">
                            Read the story
                        <span className="grid size-8 place-items-center rounded-full bg-neutral-950
                        text-white transition duration-500 ease-out-expo group-hover/cta:translate-x-0.5
                        group-hover/cta:bg-white group-hover/cta:text-primary">
                            <ArrowRight className="size-4 transition-transform duration-500 ease-out-expo
                            group-hover/cta-rotate-45" />
                        </span>
                        </Link>
                        <div className="flex items-center gap-3 text-sm text-white/75">
                            <span className="grid size-9 place-items-center rounded-full border
                            border-white/25 bg-white/10 text-xs font-semibold text-white backdrop-blur-md">
                                {article.authorName
                                    .split(" ")
                                    .map((part) => part[0])
                                    .join("")
                                    .slice(0, 2)
                                }
                            </span>
                            <span className="leading-tight">
                                {article.authorSlug ? (
                                    <Link href={`/author/${article.authorSlug}`} className="block font-medium 
                                    text-white hover:underline">
                                    {article.authorName}
                                    </Link>
                                ): (
                                    <span className="block font-medium text-white">{article.authorName}</span>
                                )}
                                {article.publishedAt ? <span className="text-xs text-white/60">{format(new Date(article.publishedAt), "MMMM d, yyyy")}</span> : null}
                            </span>
                        </div>
                </div>
            </div>

        </article>
    )
}