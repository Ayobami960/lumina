import { format } from "date-fns";
import { ChevronRight, Clock, Eye, ListTree, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleCard } from "@/components/article-card";
import {
    ConversationPreview,
    EngagementProvider,
    MobileActionBar,
    ReactionRail,
    StoryFeedback,
} from "@/components/article-engagement"
import { ArticleSkeleton } from "@/components/article-skeleton";
import { ArticleToc } from "@/components/article-doc";
import { AuthorLink } from "@/components/author-link";
import { BookmarkButton } from "@/components/bookmark-button";
import { FollowButton } from "@/components/follow-button"
import { ListenButton } from "@/components/listen-button";
import { MediaEmbed } from "@/components/media-embed";
import { QuizPanel } from "@/components/quiz-panel";
import { ScrollToTop } from "@/components/scroll-top";
import { ShareBar } from "@/components/share-bar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ViewBeacon } from "@/components/view-beacon";
import { currentUser } from "@/lib/auth-guards";
import { renderArticle } from "@/lib/editor";
import { articleOutline, plainText, readingMinutes, recommend, withHeadingIds } from "@/lib/logic";
import { getConversation, getPublishedArticle, getPublishedArticles, getReactions, isBookmarked } from "@/lib/queries"
import { jsonLd, pageMetadata, siteUrl } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const article = await getPublishedArticle(slug);
    if (!article) return { title: "Not found", robots: { index: false, follow: false } };
    return pageMetadata({
        title: article.title,
        description: article.excerpt,
        path: `/article/${article.slug}`,
        type: "article",
    });
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
    return (
        <Suspense fallback={<ArticleSkeleton />}>
            <Story params={params} />
        </Suspense>
    )
}

const number = new Intl.NumberFormat("en");

async function Story({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const article = await getPublishedArticle(slug);
    if (!article) notFound();
    const user = await currentUser();
    const [archive, saved, reactions, threads] = await Promise.all([
        getPublishedArticles(),
        user ? isBookmarked(user.id, article.id) : false,
        getReactions(article.id, user?.id),
        getConversation(article.id, user?.id)
    ]);
    // const archive = await getPublishedArticles();
    const more = recommend(archive, [article], { limit: 3 }).map(({ story }) => story);
    const outline = articleOutline(article.content);
    const sections = outline.filter((item) => item.level === 2);
    const html = withHeadingIds(renderArticle(article.content), outline);
    const words = plainText(article.content).split(" ").filter(Boolean).length;
    const minutes = readingMinutes(article.content);
    const url = `${siteUrl}/article/${article.slug}`;
    const published = article.publishedAt ? new Date(article.publishedAt) : null;
    const structuredData = {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: article.title,
        description: article.excerpt,
        image: article.coverImage,
        datePublished: article.publishedAt,
        wordCount: words,
        author: {
            "@type": "Person", name: article.authorName, url: article.authorSlug ? `${siteUrl}/author/${article.authorSlug}` : undefined
        },
        mainEntityOfPage: url,
    };
    const facts: [string, React.ReactNode][] = [
        ["Section", <Link key="section" href={`/category/${article.categorySlug}`}
            className="hover:text-primary">
            {article.categoryName}
        </Link>],
        ["Reading time", `${minutes} min`],
        ["Length", `${number.format(words)} words`],
        ["Sections", sections.length || "_"],
        ["Published", published ? format(published, "d MMM yyyy") : "Unscheduled"],
        ["Readers", number.format(article.viewCount)],
    ];




    return (
        <EngagementProvider
            articleId={article.id}
            slug={article.slug}
            authorId={article.authorId}
            viewer={user ? { id: user.id, name: user.name, role: user.role } : null}
            initialReactions={reactions}
            initialThreads={threads}
        >
            <div className="read-progress fixed inset-x-0 z-60 h-0.75 bg-primary" aria-hidden />
            <article className="pb-16">
                <ScrollToTop token={slug} />
                <script type="application/ld+json" dangerouslySetInnerHTML={{
                    __html: jsonLd(
                        structuredData)
                }} />
                <ViewBeacon slug={article.slug} />

                <header className="mx-auto max-w-4xl px-4 pt-8 text-center sm:px-6 lg:pt-14">
                    <nav aria-label="@read_crumb" className="flex items-center justify-center gap-1.5
                    text-xs text-muted-foreground">
                        <Link href="/articles" className="transition-colors hover:text-foreground">
                            Articles
                        </Link>
                        <ChevronRight className="size-3.5" aria-hidden />
                        <Link href={`/category/${article.categorySlug}`} className="transition-colors
                        hover:text-foreground">
                            {article.categoryName}
                        </Link>
                    </nav>
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-sm
                    font-medium">
                        <Link href={`/category/${article.categorySlug}`}
                            className="rounded-full bg-primary/10 px-3 py-1 tracking-[0.14em] text-primary
                        uppercase transition-colors hover:bg-primary/15"
                        >
                            {article.categoryName}
                        </Link>
                        <span className="inline-flex items-center gap-1.3 rounded-full border px-3 py-1
                        text-muted-foreground">
                            <Clock className="size-3.5" aria-hidden />
                            {minutes} min read
                        </span>
                    </div>
                    <h1 className="mx-auto mt-5 max-w--4xl text-4xl leading-[1.05] font-bold
                    tracking-[-0.03em] text-balance sm:text-5xl lg:text-4xl">
                        {article.title}
                    </h1>
                    <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-pretty
                    text-muted-foreground sm:text-xl">
                        {article.excerpt}
                    </p>
                    <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
                        <div className="flex items-center gap-3 text-left">
                            <Avatar className="size-11">
                                {article.authorImage ? <AvatarImage src={article.authorImage} alt="" /> : null}
                                <AvatarFallback className="font-semibold">
                                    {article.authorName.slice(0, 1)}
                                </AvatarFallback>
                            </Avatar>
                            <div className="text-sm leading-tight">
                                <AuthorLink name={article.authorName} slug={article.authorSlug} className="
                                font-semibold"/>
                                <p className="mt-1 flex items-center gap-3 text-muted-foreground">
                                    {published ? <time dateTime={published.toISOString()}>{format(published, "d MMMM yyyy")}</time> : null}
                                    <span aria-hidden>-</span>
                                    <span className="inline-flex items-center gap-1">
                                        <Eye className="size-3.5" aria-hidden />
                                        {number.format(article.viewCount)} reads
                                    </span>
                                </p>
                            </div>
                        </div>
                    </div>
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-2 border-y py-3">
                        <ShareBar url={url} title={article.title} />
                        <span className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden />
                        <ListenButton text={`${article.title}. ${article.excerpt}. ${plainText(article.content)}`} minutes={minutes} />
                        <BookmarkButton articleId={article.id} slug={article.slug} saved={saved} signedIn={Boolean(user)} />
                    </div>
                </header>

                <figure className="mx-auto mt-10 max-w-6xl px-4 sm:px-6 lg:px-8">
                    <div className="relative aspect-16/10 overflow-hidden rounded-[1.75rem] bg-muted
                    shadow-[0_30px_80px_40px_rgb(0_0_0/0.45)] sm:aspect-21/9">
                        <Image src={article.coverImage} alt="" fill loading="eager" fetchPriority="high"
                            className="object-cover" sizes="(min-width: 1280px) 1150px, 100vw" />
                    </div>
                    <figcaption className="mt-3 text-center text-xs text-muted-foreground">
                        {article.categoryName} - {article.title}
                    </figcaption>
                </figure>

                <div className="mx-auto mt-10 grid max-w-7xl items-start gap-8 px-4 sm:px-6 lg:mt-14
                lg:grid-cols-[3.5rem_minmax(0,1fr)_16rem] lg:px-8
                xl:grid-cols-[3.5rem_minmax(0, 1fr)_18rem] xl:gap-10">
                    <aside className="sticky top-28 hidden self-start lg:col-start-1 lg:row-start-1 lg:block" aria-label="Story actions">
                        <ReactionRail />
                    </aside>


                    <div className="min-w-0 space-y-8 lg:col-start-2 lg:row-start-1">
                        <div className="rounded-[2rem] border bg-card px-5 py-8
                        shadow-[0_1px_2px_rgb(0_0_0/0.04).0.24px_60px_-36px_rgb(0_0_0/0.25)] sm:px-10
                        sm:py-12 xl:px-16">
                            <div className="mx-auto max-w-[68ch]">
                                <section aria-labelledby="glance-heading" className="overflow-hidden
                                rounded-3xl border bg-linear-to-br from-primary/6 via-transparent to-transparent">
                                    <div className="p-5 sm:p-6">
                                        <h2 id="glance-heading" className="flex items-center gap-2 text-2xl
                                        font-semibold tracking-[0.16em] text-primary uppercase">
                                            <Sparkles className="size-4" aria-hidden />
                                            At a glance
                                        </h2>
                                        {article.keyPoints.length ? (
                                            <ul className="mt-4 space-y-3">
                                                {article.keyPoints.map((point, index) => (
                                                    <li key={point} className="flex gap-3 text-[15px] leading-relaxed">
                                                        <span className="mt-0.5 grid size-6 shrink-0 place-items-center
                                                        rounded-full bg-primary text-[11px] font-bold text-primary-foreground
                                                        tabular-nums">
                                                            {index + 1}
                                                        </span>
                                                        {point}
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <p className="mt-3 text-[15px] leading-relaxed">{article.excerpt}</p>
                                        )}
                                    </div>
                                    <dl className="grid grid-cols-2 gap-px border-t bg-border sm:grid-cols-3">
                                        {facts.map(([label, value]) => (
                                            <div key={label} className="bg-card px-5 py-3">
                                                <dt className="text-[11px] tracking-[0.12em] text-muted-foreground
                                                uppercase">
                                                    {label}
                                                </dt>
                                                <dd className="mt-0.5 text-sm font-semibold">{value}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                </section>

                                {sections.length > 1 ? (
                                    <details
                                        className="group mt-6 rounded-2xl border lg:hidden">
                                        <summary className="flex cursor-pointer list-none items-center
                                        justify-between gap-3 px-4 py-3 text-sm font-medium">
                                            <span className="inline-flex items-center gap-2">
                                                <ListTree className="size-4 text-primary" aria-hidden />
                                                On this page - {sections.length} sections
                                            </span>
                                            <ChevronRight className="size-4 transition-transform
                                            group-open:rotate-90" aria-hidden />
                                        </summary>
                                        <ol className="space-y-1 border-t px-4 py-3 text-sm">
                                            {sections.map((item, index) => (
                                                <li key={item.id}>
                                                    <a href={`#${item.id}`}
                                                        className="flex gap-3 rounded-lg py-1.5
                                                text-muted-foreground hover:text-foreground">
                                                        <span className="w-5 font-semibold text-primary tabular-nums" >
                                                            {String(index + 1).padStart(2, "0")}
                                                        </span>
                                                        {item.text}
                                                    </a>
                                                </li>
                                            ))}
                                        </ol>
                                    </details>
                                ) : null}

                                <div id="article-body" className="article-body article-lead mt-10"
                                    dangerouslySetInnerHTML={{ __html: html }} />
                                <MediaEmbed videoUrl={article.videoUrl} audioUrl={article.audioUrl} />

                                {article.tags.length ? (
                                    <div className="mt-12 flex flex-wrap items-center gap-2 border-t pt-6">
                                        <span className="mr-1 text-xs font-semibold tracking-[0.14em]
                                        text-muted-foreground uppercase">
                                            Filed under
                                        </span>
                                        <ul className="flex flex-wrap gap-2" aria-label="Tags">
                                            {article.tags.map((tag) => (
                                                <li key={tag.slug}>
                                                    <Link
                                                        href={`/tag/${tag.slug}`}
                                                        className="inline-flex h-8 items-center rounded-full border 
                                                    bg-background px-3 text-sm text-muted-foreground
                                                    transition-colors hover:border-primary hover:text-primary"
                                                    >
                                                        #{tag.name}
                                                    </Link>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ) : null}
                            </div>
                        </div>
                        <StoryFeedback />
                        {article.quiz ? (
                            <div className="*:mt-0">
                                <QuizPanel quiz={article.quiz} signedIn={Boolean(user)} slug={article.slug} />
                            </div>
                        ) : null}

                        <section className="flex flex-col gap-4 rounded-3xl border bg-card p-6
                        sm:flex-row sm:items-center" aria-label="About the author">
                            <Avatar className="size-16 text-lg">
                                {article.authorImage ? <AvatarImage src={article.authorImage} alt="" /> : null}
                                <AvatarFallback className="font-semibold">
                                    {article.authorName.slice(0, 1)}
                                </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground
                                uppercase">Written by</p>
                                <AuthorLink name={article.authorName} slug={article.authorSlug} className="mt-0.5 block text-lg
                                font-semibold" />
                                {article.authorBio ? <p className="mt-1 text-sm text-muted-foreground"></p> : null}
                            </div>
                            <Suspense fallback={null}>
                                <FollowButton kind="AUTHOR" targetId={article.authorId} label={article.authorName} size="sm" />
                            </Suspense>
                        </section>

                        <div className="rounded-3xl border bg-card p-6 sm:p-8">
                            <ConversationPreview />
                        </div>
                    </div>

                    <aside
                        className="sticky top-28 hidden h-fit max-h-[calc(100vh-8rem)] self-start overflow-y-auto lg:col-start-3 lg:row-start-1 lg:block"
                        aria-label="Story guide">
                        <ArticleToc items={outline} minutes={minutes} />

                    </aside>
                </div>

                {more.length ? (
                    <section className="mx-auto mt-20 max-w-7xl border-t px-4 pt-12 sm:px-6 lg:px-8"
                        aria-labelledby="read-next">
                        <h2 id="read-next" className="text-2xl font-semibold tracking-tight">
                            Read next
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Picked by section and tags from this story.
                        </p>
                        <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                            {more.map((item) => (
                                <ArticleCard key={item.id} article={item} />
                            ))}
                        </div>
                    </section>
                ) : null}
            </article>
            <MobileActionBar />
        </EngagementProvider>
    )

}