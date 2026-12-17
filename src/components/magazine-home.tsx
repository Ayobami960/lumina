import { format } from "date-fns";
import { ArrowRight, ArrowUpRight, LayoutGrid } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { AskBand } from "./ask-band";
import { AuthorLink } from "./author-link";
import { EmptyState } from "./empty-slate";
import { HeroCarousel } from "./hero-carousel";
import { Reveal } from "./reveal";
import { TrendingTicker } from "./trending-ticker";
import { ContentImage } from "./content-image";
import type { ArticleCardData } from "@/types";

type Category = {
    id: string;
    name: string;
    slug: string;
    description: string | null;
};

const lift = "transition duration-700 ease-out-expo hover:-translate-y-1 hover:shadow-[0_30px_40px_-32px_rgba(30,20,10,0,45)]";
const zoom = "object-cover transition duration-[1.2s] ease-out-expo group-hover:scale-[1.06]";

export function MagazineHome({
    articles,
    categories,
    recommended,
}: {
    articles: ArticleCardData[];
    categories: Category[];
    tagline: string;
    recommended?: ReactNode;
}) {
    const featured = articles[0];
    if (!featured) {
        return (
            <div className="mx-auto max-w-6xl px-4 py-16">
                <EmptyState title="The issue is empty" body="Publish a story from  the writer desk and
            it will open here." href="/login" action="Sign in" />
            </div>
        );
    }

    const [hero, stories, week, [pick = featured]] = slots(articles, [4, 3, 3, 1]);
    const fresh = [...articles].sort((a, b) => b.viewCount - a.viewCount).find((article) =>
        article.id !== pick.id) ?? featured;
    const topic = categories.find((category) => articles.filter((article) => article.categorySlug === category.slug).length >= 2) ?? categories[0];
    const askPicks = (topic ? articles.filter((article) => article.categorySlug === topic.slug) : articles.slice(0, 2));
    const pickWords = pick.title.split(" ");
    const pickAccount = pickWords.length > 2 ? 1 : 0

    return (
        <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:max-w-7xl">
            <HeroCarousel articles={hero}/>
            <TrendingTicker articles={articles}/>

            <Stories articles={stories}/>

            {recommended ? <Reveal>{recommended}</Reveal> : null}

            <AskBand storyCount={articles.length} topic={topic?.name ?? "Lumina"} picks={askPicks}/>


            <section className="mt-20" aria-labelledby="issue-heading">
                <Reveal>
                    <SectionHeading id="issue-heading" kicker="This week" title="In this issue"
                    href="/articles" action="All stories"/>
                </Reveal>
                <div className="mt-8 grid gap-4 md:gird-cols-3">
                    {week.map((article, index) => (
                        <Reveal key={article.id} delay={index * 110}>
                            <IssueCard article={article}/>
                        </Reveal>
                    ))}
                </div>
            </section>

            <Reveal className="mt-10">
                <section className="grid overflow-hidden rounded-[2rem] md:grid-cols-2" aria-label="Editor's pick and most read">
                    <Link href={`/article/${pick.slug}`} className="group relative flex flex-col
                    justify-center overflow-hidden bg-foreground p-7 text-background sm:p-12
                    dark:bg-card dark:text-foreground">
                    <span className="pointer-events-none absolute -top-24 -right-24 size-72
                    rounded-full bg-primary/25 blur-3xl transition duration-1000 ease-out-expo
                    group-hover:scale-125" aria-hidden/>
                    <p className="relative text-xs font-semibold tracking-[0.18em] text-primary uppercase">
                        Editor&apos;s pick
                    </p>
                    <p className="relative mt-4 text-3xl leading-[1.08] font-semibold
                    tracking-[-0.02em] sm:text-[2.6rem]">
                        {pickWords.map((word, wordIndex) => (
                            <span key={`${word}-${wordIndex}`}>
                                {wordIndex === pickAccount ? <span className="text-primary italic">{word}</span> : word}
                                {wordIndex < pickWords.length - 1 ? " " : ""}
                            </span>
                        ))}
                    </p>
                    <p className="relative mt-4 line-clamp-3 max-w-md text-sm leading-relaxed
                    text-background/70 dark:text-muted-foreground">
                        {pick.excerpt}
                    </p>
                    <span className="relative mt-7 inline-flex w-fit items-center gap-2 rounded-full
                    bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">
                        Read the pick
                        <ArrowRight className="size-4 transition-transform duration-500 ease-out-expo
                        group-hover:translate-x-1"/>
                    </span>
                    </Link>
                    <Link href={`/article/${fresh.slug}`} className="group relative flex min-h-80
                    items-end overflow-hidden p-4 sm:p-4">
                    <ContentImage src={fresh.coverImage} alt="" fill className={zoom} sizes="(min-width: 768px) 50vw, 100vw"/>
                    <span className="absolute inset-0 bg-linear-to-t from-black/75 via-black/15
                    to-transparent"/>
                    <span className="relative max-w-sm rounded-2xl bg-card/95 p-5 text-foreground
                    shadow-xl backdrop-blur-md transition duration-700 ease-out-expo
                    group-hover:-translate-y-1">
                        <span className="text-xs font-semibold tracking-[0.16em] text-primary
                        uppercase">
                            Most read
                        </span>
                        <span className="mt-2 block text-2xl leading-tight font-semibold
                        tracking-tight">
                            {fresh.title}
                        </span>
                        <span className="mt-2 block text-sm text-muted-foreground">
                            by {fresh.authorName}
                        </span>
                    </span>
                    </Link>
                </section>
            </Reveal>

            <section className="mt-20" aria-labelledby="categories-heading">
                <Reveal>
                    <SectionHeading id="categories-heading" kicker="Sections" title="Browse by section"
                    href="/articles" action="Everything"/>
                </Reveal>
                <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {categories.map((category, index) => {
                        const inSection = articles.filter((article) => article.categorySlug === category.slug);
                        const cover = inSection[0] ?? featured;
                        return (
                            <Reveal key={category.id} delay={index * 90}>
                                <Link href={`/category/${category.slug}`} className={`group relative flex aspect-3/4 item-end overflow-hidden rounded-[1.4rem] p-3 sm:p-4 ${lift}`}>
                                <ContentImage src={cover.coverImage} alt="" fill className={zoom} sizes=
                                "(min-width: 1024px) 22vw, 50vw"/>
                                <span className="absolute inset-0 bg-linear-to-t from-black/85 via-black/25
                                to-transparent transition-opacity duration-700 group-hover:opacity-90"/>
                                <span className="relative w-full text-white">
                                    <span className="flex items-center justify-baseline gap-2">
                                        <span className="text-lg font-semibold tracking-tight sm:text-xl">
                                            {category.name}
                                        </span>
                                        <span className="grid size-8 shrink-0 place-items-center rounded-full 
                                        bg-white/15 backdrop-blur-md transition duration-700 ease-out-expo
                                        group-hover:rotate-45 group-hover:bg-white
                                        group-hover:text-neutral-950">
                                            <ArrowUpRight className="size-4"/>
                                        </span>
                                    </span>
                                    <span className="mt-1 block text-xs text-white/70">
                                    {inSection.length} {inSection.length === 1 ? "story" : "stories"}
                                    </span>
                                    {category.description ? (
                                        <span className="mt-0 line-clamp-2 hidden max-h-0 text-white/80
                                        opacity-0 transition-all duration-700 ease-out-expo group-hover:mt-2
                                        group-hover:max-h-12 group-hover:opacity-100 sm:block">
                                            {category.description}
                                        </span>
                                    ) : null}
                                </span>
                                </Link>
                            </Reveal>
                        )
                    })}
                </div>
            </section>
        </div>
    )
}

function SectionHeading({ id, kicker, title, href, action} : { id: string; kicker: string;
    title: string; href: string; action: string }) {
        return (
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="text-xs font-semibold tracking-[0.18em] text-primary uppercase">
                        {kicker}
                    </p>
                    <h2 id={id} className="mt-2 text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
                        {title}
                    </h2>
                </div>
                <Link href={href} className="group inline-flex item-center gap-1.5 text-sm
                font-medium">
                <span className="link-sweep">{action}</span>
                <ArrowRight
                className="size-4 transition-transform duration-500 ease-out-expo
                group-hover:translate-x-1"
                />
                </Link>
            </div>
        )
    }


function Stories({ articles }: { articles: ArticleCardData[]}) {
    if (!articles.length) return null;
    return (
        <section className="mt-20" aria-labelledby="stories-heading">
            <Reveal>
                <div className="grid items-end gap-6 lg:grid-cols-[minmax(0, 1.05fr)_minmax(0,0.85fr)] lg:gap-14">
                    <div>
                        <p className="inline-flex items-center gap-1.5 rounded-full border border-foreground/15
                        px-3 py-1 text-sm">
                            <LayoutGrid className="size-3.5" aria-hidden/>
                            Latest
                        </p>
                        <h2 id="stories-heading" className="mt-5 max-w-[12em] text-4xl leading-[1.04]
                        font-semibold tracking-[-0.03em] sm:text-5xl"> 
                        Fresh from the desk. <span className="text-primary italic">worth finishing</span>
                        </h2>
                    </div>
                    <p className="max-w-md text-[15px] leading-relaxed text-muted-foreground lg:pb-1">
                        Pieces on engineering, design, product, and the tools people actually finish.
                        Each one carries audio, key points, and a short quiz.
                    </p>
                </div>
            </Reveal>
            <div className="mt-10 grid gap-8 md:grid-cols-3">
                {articles.map((article, index) => (
                    <Reveal key={article.id} delay={index * 120}>
                        <StoryCard article={article}/>
                    </Reveal>
                ))}
            </div>
            <Reveal className="mt-12 mb-6 md:mb-10 flex justify-center">
                <Link href="/articles" className="group inline-flex h-11 items-center gap-2
                rounded-full border bg-card pr-2 pl-5 text-sm font-medium shadow-sm transition
                duration-500 ease-in-out hover:border-foreground/25 hover:shadow-md">
                Browse all articles
                <span className="grid size-7 place-items-center rounded-full bg-foreground
                text-background transition duration-500 ease-out-expo group-hover:translate-x-0.5">
                    <ArrowRight className="size-3.5"/>
                </span>
                </Link>
            </Reveal>
        </section>
    )
}

function StoryCard({ article }: { article: ArticleCardData}) {
    const href = `/article/${article.slug}`
    return (
        <article className="group">
            <Link href={href} tabIndex={-1} aria-hidden className="relative block aspect-4/3 overflow-hidden
            md:aspect-4/5 rounded-[1.4rem] bg-muted">
                <ContentImage src={article.coverImage} alt="" fill className={zoom} sizes="(min-width: 768px) 35vw, 100vw"/>
                <span className="absolute inset-0 bg-linear-to-t from-black/45 via-transparent
                to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100"/>
                <span className="absolute top-4 left-4 rounded-full bg-white/70 px-2.5 py-1
                text-[11px] font-semibold tracking-[0.12em] text-neutral-900 uppercase 
                backdrop-blur-md">
                    {article.categoryName}
                </span>
                <span className="absolute right-4 bottom-4 grid size-11 translate-y-3
                place-items-center rounded-full bg-white text-neutral-950 opacity-0 shadow-lg
                group-hover:opacity-100">
                    <ArrowUpRight className="size-5"/>
                </span>
            </Link>
            {article.publishedAt ? <p className="mt-5 text-sm text-muted-foreground">
                {format(new Date(article.publishedAt), "MMMM d, yyyy")}
            </p> : null}
            <h3 className="mt-2 text-xl leading-snug font-semibold tracking-tight">
                <Link  href={href} className="link-sweep">
                {article.title}
                </Link>
            </h3>
            <div className="mt-4 flex items-center justify-between gap-3 border-t pt-3 text-sm">
                <AuthorLink name={article.authorName} slug={article.authorSlug} className="text-muted-foreground"/>
                <Link href={href} className="inline-flex items-center gap-1 font-medium">
                Read
                    <ArrowUpRight className="size-3.5 transition-transform duration-500 ease-out-expo
                    group-hover:translate-x-1"/>
                
                </Link>
            </div>
        </article>
    )
}

function IssueCard({ article }: { article: ArticleCardData}) {
    return (
        <Link href={`/article/${article.slug}`} className={` group flex h-full min-h-64
        overflow-hidden rounded-[1.4rem] border-border bg-card text-card-foreground ${lift}`}>
        <span className="relative w-32 shrink-0 overflow-hidden sm:w-2/5">
        <ContentImage src={article.coverImage} alt="" fill className={zoom} sizes="(min-width: 768px) 14vw, 128px"/>
        </span>
        <span className="flex flex-1 flex-col p-5">
            <span className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
                {article.categoryName}
            </span>
            <span className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                {article.excerpt}
            </span>
            <span className="mt-auto inline-flex item-center gap-1.5 pt-4 text-sm font-semibold text-primary">
                Read more
                  <ArrowUpRight className="size-3.5 transition-transform duration-500 ease-out-expo
                    group-hover:translate-x-1"/>
            </span>
        </span>

        </Link>
    )
}

function slots<T>(items: T[], sizes: number[]) {
    return sizes.map((size, index) => {
        const start = sizes.slice(0, index).reduce((sum, value) => sum + value, 0);
        const picked = items.slice(start, start + size);
        return picked.length ? picked : items.slice(0, size)
    })
}
