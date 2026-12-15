import { ArrowLeft, Eye } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleEditor } from "@/components/article-editor";
import { DeskHeading } from "@/components/desk-heading";
import { PageSkeleton } from "@/components/page-skeleton";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth-guards";
import { getCategories, getEditorArticle } from "@/lib/queries";

export default function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <Editor params={params} />
        </Suspense>
    );
}


async function Editor({ params }: { params: Promise<{ id: string }> }) {
    const user = await requireRole(["WRITER", "ADMIN"]);
    const { id } = await params;
    const [article, categories] = await Promise.all([
        getEditorArticle(id, user.id, user.role === "ADMIN"),
        getCategories(),
    ]);

    if (!article) notFound();
    return (
        <div className="space-y-6">
            <Button variant="ghost" size="sm" className="ml-2 text-muted-foreground">
                <Link href="/writer" className="flex items-center gap-1">
                    <ArrowLeft />
                    All stories
                </Link>
            </Button>
            <DeskHeading
                title="Edit story"
                description="Changes go live when you save a published story."
                action={
                    article.status === "PUBLISHED" && article.slug ?(
                        <Button variant="outline" className="rounded-full">
                            <Link href={`article/${article.slug}`} className="flex items-center gap-2">
                            <Eye/>
                            View live
                            </Link>
                        </Button>
                    ) : null
            }
            />
            <ArticleEditor article={article} categories={categories.map((category) => category.name)}/>
        </div>
    )
}