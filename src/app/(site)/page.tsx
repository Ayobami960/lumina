import { Suspense} from "react";
import { MagazineHome} from "@/components/magazine-home";
import { RecommendedSkeleton, RecommendedStories } from "@/components/recommended-stories";
import { getCategories, getPublishedArticles, getSettings } from "@/lib/queries";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Lumina",
  description: 
  "A calmer publication for engineering, design, product, and the tools people finish.",
  path: "/",
  absolute: true
});

export default async function HomePage () {
  const [articles, categories, settings] = await Promise.all([
    getPublishedArticles(),
    getCategories(),
    getSettings(),
  ]);

  return (
    <MagazineHome
      articles={articles}
      categories={categories}
      tagline={settings.tagline}
      recommended={
        <Suspense fallback={<RecommendedSkeleton/>}>
          <RecommendedStories exclude={articles.slice(0, 7).map((article) => article.id)}/>
        </Suspense>
      }
    />
  )
}