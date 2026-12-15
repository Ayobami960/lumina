import { Suspense } from "react";
import { ArticleEditor} from "@/components/article-editor";
import { DeskHeading } from "@/components/desk-heading";
import { PageSkeleton } from "@/components/page-skeleton";
import { requireRole } from "@/lib/auth-guards";
import { getCategories } from "@/lib/queries";
import type { EditorArticle } from "@/types";

const blank: EditorArticle = {
    id: "",
    slug: "",
    title: "",
    excerpt: "",
    content: { type: "doc", content: [{ type: "paragraph"}]},
    coverImage: "",
    category: "",
    tags: [],
    status: "DRAFT",
    scheduledAt: "",
    videoUrl: "",
    audioUrl: "",
    keyPoints: [],
    quizTitle: "",
    questions: [],
};


export default function NewArticlePage() {
    return (
        <Suspense fallback={<PageSkeleton/>}>
            <NewStory/>
        </Suspense>
    )
}

async function NewStory() {
    await requireRole(["WRITER", "ADMIN"]);
    const categories = await getCategories();
    return (
        <div className="space-y-6">
            <DeskHeading title="New story" description="Drafts stay private until you publish or
            schedule then."/>
            <ArticleEditor article={blank} categories={categories.map((category) => category.name)}/>
        </div>
    );
}