import type { MetadataRoute } from "next";
import { getAuthors, getCategories, getPublishedArticles, getTags } from "@/lib/queries";
import { siteUrl } from "@/lib/seo";


export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const [articles, categories, tags, authors] = await Promise.all([getPublishedArticles(), getCategories(), getTags(), getAuthors()]);
    return [
        { url: siteUrl, changeFrequency: "daily", priority: 0.9 },
        { url: `${siteUrl}/articles`, changeFrequency: "daily", priority: 0.9 },
        { url: `${siteUrl}/about`, changeFrequency: "monthly", priority: 0.4 },
        { url: `${siteUrl}/search`, changeFrequency: "weekly", priority: 0.3 },
        { url: `${siteUrl}/author`, changeFrequency: "weekly", priority: 0.5 },
        { url: `${siteUrl}/newsletter`, changeFrequency: "monthly", priority: 0.4 },
        ...["contact", "privacy", "terms"].map((page) => ({
            url: `${siteUrl}/${page}`,
            changeFrequency: "yearly" as const,
            priority: 0.2
        })),
        ...authors.flatMap((author) => (author.slug ? [{
            url: `${siteUrl}/author/${author.slug}`,
            changeFrequency: "weekly" as const, priority: 0.5
        }] : [])),
        ...categories.map((category) => ({
            url: `${siteUrl}/category/${category.slug}`,
            changeFrequency: "weekly" as const,
            priority: 0.6,
        })),
        ...tags.map((tag) => ({
            url: `${siteUrl}/tag/${tag.slug}`,
            changeFrequency: "weekly" as const,
            priority: 0.4,
        })),
        ...articles.map((article) => ({
            url: `${siteUrl}/article/${article.slug}`,
            lastModified: article.publishedAt ? new Date(article.publishedAt) : undefined,
            changeFrequency: "weekly" as const,
            priority: 0.8,
        }))
    ]
}