import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getAuthors } from "@/lib/queries";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
    title: "Writers",
    description: "The people who write Lumina",
    path: "/authors",
});

export default async function AuthorsPage() {
    const authors = await getAuthors();
    return (
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14 lg:max-w-7xl">
            <p className="text-xs font-semibold tracking-[0.22em] text-primary uppercase">
                The masthead
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Writer</h1>
            <p className="mt-4 max-w-xl text-lg text-muted-foreground">The people behind the stories. Follow a writer to head when they publish</p>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {authors.map((author) => (
                    <Link key={author.id} href={`/author/${author.slug}`} className="group flex gap-4
                        rounded-3xl border bg-card p-5 transition hover:-translate-y-0.5 hover:shadow-md">
                        <Avatar className="size-14 text-lg">
                            {author.image ? <AvatarImage src={author.image} alt="" /> : null}
                            <AvatarFallback className="font-semibold">
                                {author.name.slice(0, 1)}
                            </AvatarFallback>
                        </Avatar>
                        <span className="min-w-0">
                            <span className="block font-semibold transition-colors
                                group-hover:text-primary">{author.name}</span>
                            <span className="block text-sm text-muted-foreground">
                                {author.stories} {author.stories === 1 ? "story" : "stories"}
                            </span>
                            {author.bio ? <span className="mt-2 line-clamp-2 block text-sm
                                text-muted-foreground">{author.bio}</span> : null}
                        </span>
                    </Link>
                ))}
            </div>
        </div>
    );
}