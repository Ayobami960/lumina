import { Suspense } from "react";
import { PageSkeleton} from "@/components/page-skeleton";
import { SearchExplorer } from "@/components/search-explorer";
import { getLibrary } from "@/lib/queries";
import { pageMetadata }from "@/lib/seo";

export const metadata = pageMetadata({
    title: "search",
    description: "Find a story on Lumina.",
    path: "/search",
});

type Params = Promise< { q?: string; category?: string; sort?: string; length?: string}>;

export default function Page({ searchParams }: { searchParams: Params}) {
    return (
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
            <p className="text-xs font-semibold"> Search</p>
                <h1 className="mt-2 text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">
                    Find your next <span className="text-primary italic">good read</span>
                </h1>
                <p className="mt-3 max-w-xl text-muted-foreground">
                    Results update as you type.Search
                    titles, writers, sections, tags, and key points. Type are fine
                </p>
                <Suspense fallback={<PageSkeleton />}>
                    <Results searchParams={searchParams}/>
                </Suspense>
        </div>
    )
}
async function Results({ searchParams }: { searchParams: Params}) {
    const { q = "", category = "", sort, length } = await searchParams;
    const library = await getLibrary();
    const stories = library.map(({ id, title, slug, excerpt, coverImage, publishedAt, viewCount,
        authorName, authorSlug, categoryName, categorySlug, tags, keyPoints, minutes 
    }) => ({
        id,
        title,
        slug,
        excerpt,
        coverImage,
        publishedAt,
        viewCount,
        authorName,
        authorSlug,
        categoryName,
        categorySlug,
        tags,
        keyPoints,
        minutes
    }));
    return (
        <SearchExplorer
        key={`${q}|${category}`}
        stories={stories}
        initialQuery={q.slice(0, 120)}
        initialSection={library.some((story) => story.categorySlug === category) ? category : ""}
        initialSort={sort === "relevance" || sort === "newest" || sort === "popular" ? sort : null }
        initialLength={length === "quick" || length === "deep" ? length : "any"}
        />
    )
}