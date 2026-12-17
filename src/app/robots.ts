import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";


export default function robots(): MetadataRoute.Robots{
    return {
        rules: {
            userAgent: "*",
            allow: "/",
            disallow: ["/admin", "/writer", "/dashboard", "/api", "/login", "/register"],
        },
        sitemap: `${siteUrl}/sitemap.xml`,
    }
}