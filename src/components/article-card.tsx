import { format } from "date-fns";
import Link from "next/link";
import { ArticleCardData } from "@/types";
import { AuthorLink } from "./author-link";
import { ContentImage } from "./content-image";

export function ArticleCard({ article, eager = false }: { article: ArticleCardData; eager?: boolean }) {
    const href = `/article/${article.slug}`;
    return (
        <article className="group">
            <Link href={href} tabIndex={-1} aria-hidden className="relative
            block aspect-4/3
            overflow-hidden rounded-2xl bg-muted">
                <ContentImage
                    src={article.coverImage}
                    alt=""
                    fill
                    preload={eager}
                    className="object-cover transition duration-500 group-hover:scale-[1.02]"
                    sizes="(min-width: 1024px) 30vw, (min-width: 640px) 30vw, 100vw"
                />
            </Link>
            <Link href={`/category/${article.categorySlug}`} className="mt-4 inline-block text-xs
            font-semibold tracking-wide text-primary uppercase hover:underline">
                {article.categoryName}
            </Link>
            <h3 className="mt-3 text-xl leading-snug font-semibold tracking-tight">
                <Link href={href} className="transition-colors hover:text-primary">
                    {article.title}
                </Link>
            </h3>
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                {article.excerpt}
            </p>
            <p className="mt-3 text-sm text-foreground/80">
                - <AuthorLink name={article.authorName} slug={article.authorSlug} />
                {article.publishedAt ? <span className="text-muted-foreground"> - {format(new Date(article.publishedAt), "MMM d, yyyy")}</span> : null}
            </p>
        </article>
    )
}