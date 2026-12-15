import Link from "next/link";
import { Button } from "./ui/button";


export function EmptyState({
    title,
    body,
    href,
    action,
}: {
    title: string;
    body: string;
    href?: string;
    action?: string;
}) {
    return (
        <div className="rounded-3xl border border-dashed px-8 py-16 text-center">
            <h2 className="font-serif text-3xl tracking-tight">{title}</h2>
            <p className="mx-auto mt-3 max-w-md text-muted-foreground">
                {body}
            </p>
            {href && action ? (
                <Button className="mt-6">
                    <Link href={href}>{action}</Link>
                </Button>
            ) : null}
        </div>
    )
}