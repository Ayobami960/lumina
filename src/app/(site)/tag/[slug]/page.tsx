import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleCard } from "@/components/article-card";
import { EmptyState } from "@/components/empty-slate";
import { PageSkeleton } from "@/components/page-skeleton";
import { getTags, getPublishedArticles } from "@/lib/queries";
import { pageMetadata } from "@/lib/seo";


export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const tags = await getTags();
    const tag = tags.find((item) => item.slug === slug);
    if (!tag) return { title: "Not found", robots: { index: false, follow: false } };
    return pageMetadata({
        title: tag.name,
        description: `Stories  tagged ${tag.name}.`,
        path: `/tag/${tag.slug}`
    });
}


export default function Page({ params }: { params: Promise<{ slug: string }> }) {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <TagPage params={params} />
        </Suspense>
    )
}



async function TagPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const [tags, articles] = await Promise.all([getTags(), getPublishedArticles()]);
    const tag = tags.find((item) => item.slug === slug);
    if (!tag) notFound();
    const stories = articles.filter((article) => article.tags.some((item) => item.slug === slug));

    return (
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14 lg:max-w-7xl">
            <p className="text-xs font-semibold tracking-[0.22em] text-primary uppercase">
                Tag - {stories.length} {stories.length === 1 ? "story" : "stories"}
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">#{tag.name}</h1>
            {stories.length ? (
                <div className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                    {stories.map((article, index) => (
                        <ArticleCard key={article.id} article={article} eager={index === 0} />
                    ))}
                </div>
            ) : (
                <div className="mt-12">
                    <EmptyState title="Nothing filed here yet" body="Stories in this category  will 
                    gather on this page." href="/" action="Back home" />
                </div>
            )}
        </div>
    );
}