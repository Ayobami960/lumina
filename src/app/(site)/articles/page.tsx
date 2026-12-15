import { format } from "date-fns";
import { ArrowUpRight, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArticleSort } from "@/components/article.sort";
import { AuthorLink } from "@/components/author-link";
import { EmptyState } from "@/components/empty-slate";
import { PageSkeleton } from "@/components/page-skeleton";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { getCategories, getPublishedArticles, getTags } from "@/lib/queries";
import { jsonLd, pageMetadata, siteUrl } from "@/lib/seo";
import type { ArticleCardData } from "@/types";

export const metadata = pageMetadata({
    title: "Articles",
    description: "Every published story on Lumina, filtered by section., tag, and how you want to read",
    path: "/articles",
});


type Filters = { q?: string; category?: string; tag?: string; sort?: string };

export default function Page({ searchParams }: { searchParams: Promise<Filters> }) {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <Archive searchParams={searchParams} />
        </Suspense>
    )
}

function hrefFor(current: Filters, patch: Partial<Filters>) {
    const next = { ...current, ...patch };
    const params = new URLSearchParams();
    if (next.q) params.set("q", next.q);
    if (next.category) params.set("category", next.category);
    if (next.tag) params.set("tag", next.tag);
    if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
    const value = params.toString();
    return value ? `/articles?${value}` : "/articles";
}

async function Archive({ searchParams }: { searchParams: Promise<Filters> }) {
    const raw = await searchParams;
    const filters: Filters = {
        q: raw.q?.trim() ?? "",
        category: raw.category ?? "",
        tag: raw.tag ?? "",
        sort: raw.sort === "oldest" || raw.sort === "reads" ? raw.sort : "newest",
    };
    const [archive, categories, tags] = await Promise.all([getPublishedArticles(), getCategories(), getTags()]);
    const needle = filters.q?.toLowerCase() ?? "";
    let stories = archive.filter((article) => {
        if (filters.category && article.categorySlug !== filters.category) return false;
        if (filters.tag && !article.tags.some((tag) => tag.slug === filters.tag)) return false;
        if (!needle) return true;
        const haystack = [article.title, article.excerpt, article.authorName, article.categoryName,
        ...article.tags.map((tag) => tag.name)].join(" ").toLowerCase();
        return haystack.includes(needle);
    });

    stories = [...stories].sort((a, b) => {
        if (filters.sort === "reads") return b.viewCount - a.viewCount;
        const aTime = a.publishedAt ? +new Date(a.publishedAt) : 0;
        const bTime = b.publishedAt ? +new Date(b.publishedAt) : 0;
        return filters.sort === "oldest" ? aTime - bTime : bTime - aTime;
    });
    const [featured, ...rest] = stories;
    const structuredData = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Articles",
        url: `${siteUrl}/articles`,
        mainEntity: {
            "@type": "ItemList",
            numberOfItems: stories.length,
            itemListElement: stories.slice(0, 12).map((article, index) => ({
                "@type": "ListItem",
                position: index + 1,
                url: `${siteUrl}/article/${article.slug}`,
                name: article.title,
            })),
        },
    };

    return (
        <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:max-w-7xl lg:py-16">
            <script type="application./ld+json" dangerouslySetInnerHTML={{
                __html: jsonLd(
                    structuredData)
            }} />
            <header className="mx-auto max-w-2xl text-center">
                <p className="text-sm font-medium text-primary">Read our blog</p>
                <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Browse our stories</h1>
                <p className="mt-3 text-muted-foreground">Pieces from the desk on engineering.
                    design, product, and the tools people finish
                </p>
            </header>

            <div className="mt-12 grid items-start gap-10 lg:grid-cols-[13.5rem_minmax(0,1fr)]">
                <aside>
                    <Card className="sticky top-24 gap-5 bg-card p-4
                        shadow-[0_10px_30px_-24px_rgba(12,12,14,0.35)] ring-border">
                        <form action="/articles" className="grid gap-4">
                            {filters.category ? <input type="hidden" name="category" value={filters.category} /> : null}
                            {filters.tag ? <input type="hidden" name="tag" value={filters.category} /> : null}
                            {filters.sort !== "newest" ? <input type="hidden" name="sort" value={filters.sort} /> : null}
                            <div className="grid gap-2">
                                <Label htmlFor="articles-q">Search</Label>
                                <div className="relative">
                                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4
                                    -translate-y-1/2 text-muted-foreground "/>
                                    <Input id="articles-q" name="q" defaultValue={filters.q} placeholder="
                                    Search articles..." className="h-10 rounded-full bg-background pr-10 pl-9" />
                                    <Button type="submit" variant="ghost" size="icon" className="absolute top-1/2 right-1 -translate-y-1/2"
                                        aria-label="Search">
                                        <ArrowUpRight />
                                    </Button>
                                </div>
                            </div>
                        </form>
                        <div className="grid gap-2">
                            <Label>Filter</Label>
                            <ArticleSort q={filters.q ?? ""} category={filters.category ?? ""}
                                tag={filters.tag ?? ""} sort={filters.sort ?? "newest"} />
                        </div>
                        <Separator />
                        <FilterList title="Browse by section" current={filters.category ?? ""}
                            items={[{
                                slug: "", name: "All section"
                            }, ...categories.map((category) => ({
                                slug:
                                    category.slug, name: category.name
                            }))]} href={(slug: any) => hrefFor(filters, {
                                category: slug
                            })} />
                        <Separator />
                        <FilterList title="Browse by tag" current={filters.tag ?? ""}
                            items={[{
                                slug: "", name: "All tags"
                            }, ...tags.map((tag) => ({
                                slug:
                                    tag.slug, name: tag.name
                            }))]} href={(slug: any) => hrefFor(filters, {
                                tag: slug
                            })} />
                    </Card>
                </aside>
                <div>
                    {featured ? (
                        <div className="grid gap-1">
                            <Featured article={featured} />
                            {rest.length ? (
                                <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2">
                                    {rest.map((article) => (
                                        <StoryCard key={article.id} article={article} />
                                    ))}
                                </div>
                            ) : null}
                        </div>
                    ) : (
                      <div className="mt-6">
                          <EmptyState title="No stories in this filter" body="Clear or tag, or try
                        another word." href="/articles" action="Show every article" />
                      </div>
                    )}
                </div>
            </div>
        </div>
    )

}

function FilterList({ title, current, items, href }: {
    title: string; current: string; items:
    { slug: string; name: string }[]; href: (slug: string) => string
}) {
    return (
        <div>
            <p className="text-sm font-medium text-primary">{title}</p>
            <ul className="mt-2 grid gap-1">
                {items.map((item) => {
                    const on = current === item.slug;
                    return (
                        <li key={item.slug || "all"}>
                            <Button variant={on ? "secondary" : "ghost"} size="sm" className="w-full justify-start">
                                <Link href={href(item.slug)} aria-current={on ? "true" : undefined}>
                                    {item.name}
                                </Link>
                            </Button>
                        </li>
                    )
                })}
            </ul>
        </div>
    )
}


function Featured({ article }: { article: ArticleCardData }) {
    return (
        <article className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]
        lg:items-center">
            <Link href={`/article/${article.slug}`} className="relative block aspect-4/5
            overflow-hidden rounded-3xl bg-muted">
                <Image
                    src={article.coverImage} alt="" fill className="object-cover"
                    sizes="(min-width: 1024px) 40vw, 100vw" priority />
            </Link>
            <div className="lg:pl-2">
                <p className="text-xs font-medium text-primary">Featured</p>
                <h2 className="mt-2 text-3xl leading-tight font-bold tracking-tight">
                    <Link href={`/article/${article.slug}`}>{article.title}</Link>
                </h2>
                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                    {article.excerpt}
                </p>
                <Byline article={article} />
            </div>
        </article>
    )
}

function StoryCard({ article }: { article: ArticleCardData }) {
    return (
        <article>
            <Link href={`/article/${article.slug}`} className="relative block aspect-16/10
            overflow-hidden rounded-3xl bg-muted">
                <Image src={article.coverImage} alt="" fill className="object-cover"
                    sizes="(min-width: 1024px) 30vw, 100vw" />
            </Link>
            <p className="mt-4 text-xs font-medium text-primary">{article.categoryName}</p>
            <h2 className="mt-1 text-xl leading-snug font-bold tracking-tight">

                <Link href={`/article/${article.slug}`}>
                    {article.title}
                </Link>
            </h2>
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                {article.excerpt}
            </p>
            <Byline article={article} />
        </article>
    );
}

function Byline({ article }: { article: ArticleCardData }) {
    return (
        <div className="mt-4 flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-sm
            font-semibold">
                {article.authorName.slice(0, 1)}
            </span>
            <span className="min-w-0 flex-1">
                <AuthorLink name={article.authorName} slug={article.authorSlug} className="block 
                truncate text-sm font-medium" />
                <span className="block text-xs text-muted-foreground">
                    {article.publishedAt ? format(new Date(article.publishedAt), "MMM d, yyyy") : "Unscheduled"}
                </span>
                <Link href={`/article/${article.slug}`} aria-label={`Read ${article.title}`} className="
                text-muted-foreground hover:text-primary">
                    <ArrowUpRight className="size-4"/>
                </Link>
            </span>
        </div>
    )
}