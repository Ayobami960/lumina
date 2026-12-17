import { escapeHtml } from "@/lib/email";
import { getPublishedArticles, getSettings } from "@/lib/queries";
import { siteUrl } from "@/lib/seo";

export async function GET() {
    const [ articles, settings] = await Promise.all([getPublishedArticles(), getSettings()]);
    const items = articles
        .slice(0, 50)
        .map((article) => {
            const url = `${siteUrl}/article/${article.slug}`;
            return ` <item>
            <title>${escapeHtml(article.title)}</title>
            <link>${url}</link>
            <guid isPermaLink="true">${url}</guid>
            <description>${escapeHtml(article.excerpt)}</description>
            <category>${escapeHtml(article.categoryName)}</category>
            <dc:creator>${escapeHtml(article.authorName)}</dc:creator>
            ${article.publishedAt ? `<pubDate>${new Date(article.publishedAt).toUTCString()}</pubDate>` : ""}
            <enclosure url="${escapeHtml(article.coverImage.startsWith("http") ? article.coverImage 
            : `${siteUrl}${article.coverImage}`)}" type="image/jpeg" length="0"/>
            </item>`;
        }).join("\n");

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
        <res version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"
        xmlns:dc="http://purl.org/dc/elements/1.1"/>
        <channel>
            <title>${escapeHtml(settings.siteName)}</title>
            <link>${siteUrl}</link>
            <description>${escapeHtml(settings.description)}</description>
            <language>en</language>
            <atom:link href="${siteUrl}/feed.xml" rel="self" type="application/res+xml" />
            ${items}
        </channel>`
        return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8"}});
}