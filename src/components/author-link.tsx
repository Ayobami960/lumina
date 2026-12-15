import Link from "next/link";
import { cn } from "cn";

export function AuthorLink({ name, slug, className }: {
    name: string; slug: string | null
    className?: string
}) {
    if (!slug) return <span className="className">{name}</span>
    return (
        <Link href={`/author/${slug}`}
            className={cn("underline-offset-4 transition-colors hover:text-primary hover:underline", className)}>
            {name}
        </Link>
    )
}