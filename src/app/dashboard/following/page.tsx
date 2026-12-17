import Link from "next/link";
import { Suspense } from "react";
import { FollowToggle } from "@/components/follow-toggle";
import { deskPanel } from "@/components/desk-panel";
import { PageSkeleton } from "@/components/page-skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { requireRole } from "@/lib/auth-guards";
import { getAuthors, getCategories, getFollowing } from "@/lib/queries";
import { cn } from "cn";



export default function FollowingPage() {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <Following />
        </Suspense>
    );
}

async function Following () {
    const user = await requireRole(["USER"]);
    const [following, categories, authors] = await Promise.all([getFollowing(user.id),
        getCategories(), getAuthors()]);
    const followedSections = new Set(following.categories.map((item) => item.id));
    const followedWriters = new Set(following.authors.map((item) => item.id));
    const writers = authors.filter((author) => author.id !== user.id);

    return (
        <div className="space-y-4">
            <div>
                <h1 className="font-sans text-2xl font-semibold tracking-tight text-foreground">
                    Following
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Follow sections and writers. When they publish, the story shows up in your
                    notification and shapes your recommendations.
                </p>
            </div>
            <section className={cn(deskPanel, "p-5")} aria-labelledby="section-heading">
                <h2 id="section-heading" className="font-semibold">
                    Sections <span className="font-normal text-muted-foreground">{followedSections.size} followed</span>
                </h2>
                <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {categories.map((category) => (
                        <li key={category.id} className="flex min-w-0 items-center justify-baseline
                        gap-3 rounded-2xl bg-muted/60 px-4 py-3">
                            <div className="min-0">
                                <Link href={`/category/${category.slug}`} className="font-medium
                                hover:text-primary">
                                {category.name}
                                </Link>
                                {category.description ? <p className="truncate text-sm text-muted-foreground">
                                    {category.description}
                                </p> : null}
                            </div>
                            <div className="shrink-0">
                                <FollowToggle kind="CATEGORY" targetId={category.id} label={category.name}
                                following={followedSections.has(category.id)} signedIn size="sm"/>
                            </div>
                        </li>
                    ))}
                </ul>
            </section>

            <section className={(cn(deskPanel, "p-5"))} aria-labelledby="writers-heading">
                <h2 id="writers-heading" className="font-semibold">
                    Writers <span className="font-normal text-muted-foreground">{followedWriters.size} followed</span>
                </h2>
                <ul>
                    {writers.map((author) => (
                        <li key={author.id} className="flex min-w-0 items-center justify-between gap-3
                        rounded-2xl bg-muted/60 px-4 py-3">
                            <Link href={`/author/${author.slug}`} className="flex min-w-0 items-center
                            gap-3 hover:text-primary">
                            <Avatar className="size-9">
                                {author.image ? <AvatarImage src={author.image} alt=""/> : null}
                                <AvatarFallback>{author.name.slice(0, 1)}</AvatarFallback>
                            </Avatar>
                            <span className="min-w-0">
                                <span className="block truncate font-medium">{author.name}</span>
                                <span className="block text-sm text-muted-foreground">
                                    {author.stories} {author.stories === 1 ? "story" : "stories"}
                                </span>
                            </span>
                            </Link>
                            <div className="shrink-0">
                                <FollowToggle kind="AUTHOR" targetId={author.id} label={author.name}
                                following={followedWriters.has(author.id) } signedIn size="sm"/>
                            </div>
                        </li>
                    ))}
                    {writers.length === 0 ? <li className="text-sm text-muted-foreground">
                        No writers have published yet.
                    </li> : null}
                </ul>
            </section>
        </div>
    )
}