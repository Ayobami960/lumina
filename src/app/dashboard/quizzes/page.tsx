import { format } from "date-fns";
import Link from "next/link";
import { Suspense } from "react";
import { deskPanel } from "@/components/desk-panel";
import { EmptyState } from "@/components/empty-slate";
import { PageSkeleton } from "@/components/page-skeleton";
import { requireRole } from "@/lib/auth-guards";
import { getAttempts } from "@/lib/queries";
import { cn } from "cn";


export default function QuizzesPage() {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <QuizList />
        </Suspense>
    );
}

async function QuizList() {
    const user = await requireRole(["USER"]);
    const attempts = await getAttempts(user.id);
    return (
        <div>
            <h1 className="font-sans text-2xl font-semibold tracking-tight text-foreground">Quizzes</h1>
            <p className="mt-1 text-sm text-muted-foreground">Scores from stories you finished.</p>
            {attempts.length ? (
                <ul className="mt-4 space-y-3">
                    {attempts.map((attempt) => {
                        const score = Math.round((attempt.score / Math.max(attempt.total, 1)) * 100)
                        return (
                            <li key={attempt.id} className={cn(deskPanel, "flex flex-wrap items-center gap-4 p-4")}>
                                <div className="grid size-16 shrink-0 place-center rounded-full"
                                    style={{ background: `conic-gradient(var(--primary) ${score}%, var(--muted) 0)` }}>
                                    <span className="grid size-11 place-items-center rounded-full b-card
                            text-xs font-semibold text-foreground">
                                        {attempt.score}/{attempt.total}
                                    </span>
                                </div>
                                <div className="min-w-0 flex-1">
                                    <Link href={`/article/${attempt.quiz.article.slug}`} className="font-medium
                            text-foreground hover:text-primary">
                                        {attempt.quiz.article.title}
                                    </Link>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {attempt.quiz.title}
                                    </p>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    {format(attempt.createdAt, "MMM d, yyyy")}
                                </p>
                            </li>
                        )
                    })}
                </ul>
            ) : (
                <div className="mt-4">
                    <EmptyState title="No quiz scores" body="Take the quiz at end of the story and 
                    the result lands here" href="/" action="Find a story" />
                </div>
            )}

        </div>
    )
}