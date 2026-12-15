import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleCard } from "@/components/article-card";
import { EmptyState } from "@/components/empty-slate";
import { PageSkeleton } from "@/components/page-skeleton";
import { getCategories, getPublishedArticles } from "@/lib/queries";
import { pageMetadata } from "@/lib/seo";
import { FollowButton } from "@/components/follow-button";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const categories = await getCategories();
    const category = categories.find((item) => item.slug === slug);
    if (!category) return { title: "Not found", robots: { index: false, follow: false } };
    return pageMetadata({
        title: category.name,
        description: category.description || `Stories find under ${category.name}.`,
        path: `/category/${category.slug}`
    });
}


export default function Page({ params }: { params: Promise<{ slug: string }> }) {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <Category params={params} />
        </Suspense>
    )
}

async function Category({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const [categories, articles] = await Promise.all([getCategories(), getPublishedArticles()]);
    const category = categories.find((item) => item.slug === slug);
    if (!category) notFound();
    const stories = articles.filter((article) => article.categorySlug === slug);

    return (
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14 lg:max-w-7xl">
            <p className="text-xs font-semibold tracking-[0.22em] text-primary uppercase">
                Section - {stories.length} {stories.length === 1 ? "story" : "stories"}
            </p>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
                        {category.name}
                    </h1>
                    {category.description ? <p className="mt-4 max-w-xl text-lg text-muted-foreground">
                        {category.description}</p> : null}
                </div>
                <Suspense fallback={null}>
                    <FollowButton kind="CATEGORY" targetId={category.id} label={category.name} />
                </Suspense>
            </div>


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