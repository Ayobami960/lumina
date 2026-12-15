import Link from "next/link";
import type { CSSProperties } from "react";
import type { ArticleCardData } from "@/types";


export function TrendingTicker({ articles }: { articles: ArticleCardData[]}) {
    const trending = [...articles].sort((a, b) => b.viewCount - a.viewCount).slice(0, 8);
    if (trending.length < 3) return null;


    const row = (hidden: boolean) => (
        <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
            {trending.map((article, index) => (
                <li key={article.id} className="flex items-center">
                    <Link href={`/article/${article.slug}`} tabIndex={hidden ? -1 : undefined}
                    className="group flex item-center gap-3 px-6 py-3.5 whitespace-normal"
                    >
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {String(
                            index * 1).padStart(2, "0")}</span>
                    <span className="text-[11px] font-semibold tracking-[0.14em] text-primary
                    uppercase">
                        {article.categoryName}</span>
                        <span className="like-sweep text-sm font-medium">{article.title}</span>
                    </Link>
                    <span className="size-1 rounded-full bg-foreground/25"/>
                </li>
            ))}
        </ul>
    );

    return (
        <section aria-label="Trending stories" className="mt-5 flex items-stretch overflow-hidden
        rounded-full border border-border bg-card shadow-[0_10px_40px_-28px_rgba(0,0,0,0.35)]">
            <p className="relative z-10 flex shrink-0 items-center gap-2 border-r border-border
            bg-card pr-4 pl-5 text-xs font-semibold tracking-[0.16em] uppercase">
                <span className="relative flex size-2">
                    <span className="absolute inset-0 animate-ping rounded-full bg-primary/60
                    motion-reduce:hidden"/>
                    <span className="relative size-2 rounded-full bg-primary"/>
                </span>
                Trending
            </p>
            <div className="marquee-track flex w-max"
            style={{ "--marquee-duration": `${trending.length * 7}s`} as CSSProperties}>
                {row(false)}
                {row(true)}
            </div>
        </section>
    )
}