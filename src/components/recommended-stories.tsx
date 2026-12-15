import { Sparkles} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { currentUser } from "@/lib/auth-guards";
import { recommend} from "@/lib/logic";
import { getFollowing, getPublishedArticles, getReadingBasis } from "@/lib/queries";
import { ContentImage } from "./content-image";

export async function RecommendedStories({ exclude = []}: { exclude?: string[]}) {
    const [user, articles] = await Promise.all([currentUser(), getPublishedArticles()]);
    const [basis, following] = user 
    ? await Promise.all([getReadingBasis(user.id), getFollowing(user.id)])
    : [[], { categories: [], authors: []}];

    const followed = {
        categorySlugs: following.categories.map((category) => category.slug),
        authorIds: following.authors.map((author) => author.id),
    };
    const picks = recommend(articles, basis, { limit: 4, exclude, followed});
    if (!picks.length) return null;
    const personal = basis.length > 0 || followed.categorySlugs.length > 0 || followed.authorIds.length > 0;


    return (
        <section>
            <Heading
            title={personal ? `Picked for you, ${user?.name.split(" ")[0]}` : "Recommended reads"}
            body={
                personal
                    ? "Based on that you read, save, and follow. The more you read, the sharper this gets"
                    : user
                        ? "Popular with reader right now, Read, save, or follow and this list starts to learn what you like."
                        : "Popular with reader right now."
            }
            action={
                user ? null : (
                    <Link href="/login"
                    className="font-medium text-foreground underline-offset-4
                    hover:underline"
                    >
                        Sign in for picks based on your reading
                    </Link>
                )
            }
            />
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {picks.map(({ story, reason }) => (
                    <Link
                    key={story.id}
                    href={`/article/${story.slug}`}
                    className="group flex flex-col rounded-3xl border bg-card p-3 transition
                    duration-700 ease-out-expo hover:-translate-y-1 
                    hover:shadow-[0_30px_60px_-32px_rgba(30,20,10,0.45)]"
                    >
                        <span className="relative block aspect-4/3 overflow-hidden rounded-2xl bg-muted">
                        <ContentImage src={story.coverImage} alt="" fill className="object-cover transition
                        duration-[1.2s] ease-out-expo group-hover:scale-[1.06]" sizes="(min-width: 1024px) 22vw, (min-width: 64px) 45vw, 100vw"/>
                        </span>
                        <span className="flex flex-1 flex-col px-1 pt-4 pb-1">
                            <Badge variant="outline" className="max-w-full truncate rounded-full
                            text-[11px] font-medium text-primary">
                                {reason}
                            </Badge>

                            <span className="mt-3 line-clamp-2 text-lg leading-snug font-semibold
                            tracking-tight transition-colors duration-500 group-hover:text-primary">
                                {story.title}
                            </span>
                            <span className="mt-auto pt-3 text-sm text-muted-foreground">
                                {story.authorName} - {story.categoryName}
                            </span>
                        </span>
                    
                    </Link>
                ))}
            </div>
        </section>
    )
}



export function RecommendedSkeleton() {
    return (
        <section className="mt-16" aria-hidden>
            <Heading title="Recommended reads" body="Finding stories for you.."/>
            <div className="mt-8 grid gap-4 sm:gird-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }, (_, index) => (
                    <div key={index} className="rounded-3xl border bg-card p-3">
                        <Skeleton className="aspect-4/3 rounded-2xl"/>
                        <Skeleton className="mt-4 h-5 w-28 rounded-full"/>
                        <Skeleton className="mt-3 h-5 w-full"/>
                        <Skeleton className="mt-2 h-5 w-2/3"/>
                    </div>
                ))}
            </div>
        </section>
    )
}


function Heading({ title, body, action}: { title: string; body: string; action?: React.ReactNode }) {
    return (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
                <p className="inline-flex items-center gap-1.5 rounded-full border
                border-foreground/15 px-3 py-1 text-sm">
                    <Sparkles className="size-3.5 text-primary" aria-hidden/>
                    Recommended
                </p>
                <h2 id="recommended-heading" className="mt-5 text-3xl leading-tight font-black
                tracking-tight sm:text-4xl">
                    {title}
                </h2>
            </div>
            <div className="max-w-sm space-y-2 text-sm leading-relaxed text-muted-foreground
            sm:text-right">
                <p>{body}</p>
                {action}
            </div>
        </div>
    )

}