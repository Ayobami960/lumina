
import { format } from "date-fns";
import { Globe, MapPin } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ArticleCard } from "@/components/article-card";
import { EmptyState } from "@/components/empty-slate";
import { FollowButton } from "@/components/follow-button";
import { PageSkeleton } from "@/components/page-skeleton";
import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

import { getAuthor } from "@/lib/queries";
import { jsonLd, pageMetadata, siteUrl } from "@/lib/seo";


type Params = {
    params: Promise<{
        slug: string;
    }>;
};


export async function generateMetadata({ params }: Params) {
    const { slug } = await params;
    const author = await getAuthor(slug);

    if (!author) {
        return {
            title: "Not found",
            robots: {
                index: false,
                follow: false,
            },
        };
    }

    return pageMetadata({
        title: author.name,
        description:
            author.bio || `Stories by ${author.name} on Lumina.`,
        path: `/author/${slug}`,
        image: author.image ?? undefined,
    });
}


export default function AuthorPage({ params }: Params) {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <Author params={params} />
        </Suspense>
    );
}


async function Author({ params }: Params) {
    const { slug } = await params;
    const author = await getAuthor(slug);

    if (!author) {
        notFound();
    }

    // Structured data for search engines
    const structuredData = {
        "@context": "https://schema.org",
        "@type": "ProfilePage",
        mainEntity: {
            "@type": "Person",
            name: author.name,
            description: author.bio ?? undefined,
            url: `${siteUrl}/author/${slug}`,
            image: author.image ?? undefined,
        },
    };

    return (
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-14 lg:max-w-7xl">
            {/* JSON-LD Structured Data */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: jsonLd(structuredData),
                }}
            />

            {/* Author Profile */}
            <header className="rounded-3xl border bg-card p-6 sm:p-8">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                    {/* Avatar */}
                    <Avatar className="size-20 text-2xl sm:size-24">
                        {author.image ? (
                            <AvatarImage
                                src={author.image}
                                alt={author.name}
                            />
                        ) : null}

                        <AvatarFallback className="font-semibold">
                            {author.name.slice(0, 1).toUpperCase()}
                        </AvatarFallback>
                    </Avatar>

                    {/* Author Information */}
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                                {author.name}
                            </h1>

                            <Badge
                                variant="outline"
                                className="rounded-full"
                            >
                                {author.role === "ADMIN"
                                    ? "Editor"
                                    : author.role === "WRITER"
                                      ? "Writer"
                                      : "Contributor"}
                            </Badge>
                        </div>

                        {author.bio ? (
                            <p className="mt-2 max-w-2xl text-muted-foreground">
                                {author.bio}
                            </p>
                        ) : null}

                        {/* Author Details */}
                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                            {author.location ? (
                                <span className="inline-flex items-center gap-1.5">
                                    <MapPin className="size-3.5" />
                                    {author.location}
                                </span>
                            ) : null}

                            {author.website ? (
                                <a
                                    href={author.website}
                                    target="_blank"
                                    rel="noopener noreferrer nofollow"
                                    className="inline-flex items-center gap-1.5 hover:text-primary"
                                >
                                    <Globe className="size-3.5" />
                                    {author.website
                                        .replace(/^https?:\/\//, "")
                                        .replace(/\/$/, "")}
                                </a>
                            ) : null}

                            <span>
                                Writing since{" "}
                                {format(
                                    new Date(author.joined),
                                    "MMMM yyyy"
                                )}
                            </span>
                        </div>
                    </div>

                    {/* Follow Button */}
                    <Suspense fallback={null}>
                        <FollowButton
                            kind="AUTHOR"
                            targetId={author.id}
                            label={author.name}
                        />
                    </Suspense>
                </div>

                {/* Author Statistics */}
                <dl className="mt-6 grid grid-cols-3 gap-4 border-t pt-6 text-center sm:max-w-md sm:text-left">
                    <Stat
                        label="Stories"
                        value={author.stories.length}
                    />

                    <Stat
                        label="Reads"
                        value={author.views}
                    />

                    <Stat
                        label="Sections"
                        value={author.sections.length}
                    />
                </dl>
            </header>

            {/* Published Stories */}
            <h2 className="mt-12 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Stories by {author.name.split(" ")[0]}
            </h2>

            {author.stories.length > 0 ? (
                <div className="mt-6 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                    {author.stories.map((article, index) => (
                        <ArticleCard
                            key={article.id}
                            article={article}
                            eager={index === 0}
                        />
                    ))}
                </div>
            ) : (
                <div className="mt-6">
                    <EmptyState
                        title="Nothing published yet"
                        body="Stories from this writer will show up here once they go live."
                        href="/articles"
                        action="Browse all articles"
                    />
                </div>
            )}
        </div>
    );
}


function Stat({
    label,
    value,
}: {
    label: string;
    value: number;
}) {
    return (
        <div>
            <dt className="text-xs text-muted-foreground">
                {label}
            </dt>

            <dd className="mt-1 text-2xl font-bold tabular-nums">
                {value.toLocaleString("en-US")}
            </dd>
        </div>
    );
}
