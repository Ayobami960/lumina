import Link from "next/link";
import { Suspense } from "react";
import { DeskHeading } from "@/components/desk-heading";
import { CategoryForm, TagForm } from "@/components/taxonomySchema-forms";
import { PageSkeleton } from "@/components/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { requireRole } from "@/lib/auth-guards";
import { getCategories, getTags } from "@/lib/queries";


export default function TaxonomyPage() {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <Taxonomy />
        </Suspense>
    )
}


async function Taxonomy() {
    await requireRole(["WRITER", "ADMIN"]);
    const [categories, tags] = await Promise.all([getCategories(), getTags()]);

    return (
        <div className="space-y-8">
            <DeskHeading title="Categories & tags" description="Section shape the site navigation. 
            Tags connect stories across sections."/>
            <div className="grid items-start gap-4 lg:grid-cols-2">
                <Card className="rounded-2xl">
                    <CardHeader>
                        <CardTitle className="text-lg font-semibold">Categories</CardTitle>
                        <CardDescription>{categories.length} section on the site</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <ul className="divide-y rounded-xl border">
                            {categories.map((category) => (
                                <li key={category.id} className="flex item-start justify-between gap-3 px-4
                                py-3">
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium">{category.name}</p>
                                        {category.description ? <p className="mt-0.5 text-sm
                                        text-muted-foreground">{category.description}</p> : null}
                                    </div>
                                    <Link href={`category/${category.slug}`} className="shrink-0 text-xs
                                    text-primary hover:underline">
                                        View
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        <Separator/>
                        <div>
                            <p className="mt-3 text-sm font-medium">Add or update a category</p>
                            <CategoryForm/>
                        </div>
                    </CardContent>
                </Card>
                <Card className="rounded-2xl">
                    <CardHeader>
                        <CardTitle className="text-lg font-semibold">Tags</CardTitle>
                        <CardDescription>{tags.length} tags in use</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {tags.length ? (
                            <div className="flex flex-wrap gap-2">
                                {tags.map((tag) => (
                                    <Badge key={tag.id} variant="outline" className="h-7 rounded-full">
                                        <Link href={`tag/${tag.slug}`}>{tag.name}</Link>
                                    </Badge>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">No tags yet</p>
                        )}
                        <Separator/>
                        <div>
                            <p className="mb-3 text-sm font-medium">Add a tag</p>
                            <TagForm/>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}