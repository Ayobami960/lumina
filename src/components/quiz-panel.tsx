"use client";


import { useMutation } from "@tanstack/react-query";
import { Check, ListChecks, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { submitQuiz } from "@/lib/actions";


export function QuizPanel({
    quiz,
    signedIn,
    slug,
}: {
    quiz: { id: string; title: string; questions: { prompt: string; choices: string[] }[] };
    signedIn: boolean;
    slug: string;
}) {
    const [answers, setAnswers] = useState<number[]>(quiz.questions.map(() => -1));
    const mutation = useMutation({
        mutationFn: async () => {
            const result = await submitQuiz(quiz.id, answers);
            if (!result.ok || !result.data) throw new Error(result.ok ? "Could not score" : result.error);
            return result.data;
        },
        onSuccess: (data) => toast.success(`You scored ${data.score} of ${data.total}`),
        onError: (error: Error) => toast.error(error.message),
    });
    const scored = mutation.data;
    const answered = answers.filter((answer) => answer >= 0).length;

    function retry() {
        mutation.reset();
        setAnswers(quiz.questions.map(() => -1));
    }


    return (
        <Card className="mt-16 gap-6 rounded-3xl py-6 md:py-8">
            <CardHeader className="px-6 md:px-8">
                <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.18em]
                text-primary uppercase">
                    <ListChecks className="size-4" />
                </p>
                <CardTitle className="mt-1 text-2xl font-bold tracking-tight">
                    {quiz.title}
                </CardTitle>
                <CardDescription>
                    {signedIn ? "Your score is saved to your desk." : "Sign in to save your score"}
                </CardDescription>
                </CardHeader>
                <CardContent className="px-4 md:px-8">
                    <ul className="space-y-7">
                        {quiz.questions.map((question, index) => {
                            const correct = scored?.detail[index];
                            return (
                                <li key={index}>
                                    <fieldset disabled={Boolean(scored)}>
                                        <legend className="flex items-start gap-2 font-medium">
                                            <span className="text-muted-foreground tabular-nums">{index + 1}</span>
                                            <span>{question.prompt}</span>
                                            {scored ? (
                                                <span className={cn(`ml-auto grid size-6 shrink-0 place-items-center
                                                rounded-full`, correct ? "bg-poster/15 text-poster" : "bg-destructive/15 text-destructive")}>
                                                    {correct ? <Check className="size-3.5" /> : <X className="size-3.5" />}

                                                </span>
                                            ) : null}
                                        </legend>
                                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                            {question.choices.map((choice, choiceIndex) => {
                                                const picked = answers[index] === choiceIndex;
                                                return (
                                                    <button
                                                        key={choiceIndex}
                                                        type="button"
                                                        aria-pressed={picked}
                                                        className={cn(
                                                            `flex items-center gap-3 rounded-xl border px-3.5  py-2.5 
                                                            text-left text-sm transition-colors disabled:cursor-default`,
                                                            !scored && "hover-border-foreground/30 hover:bg-muted/60",
                                                            picked && !scored && "border-primary bg-primary/10",
                                                            picked && scored && correct && "border-poster bg-poster/10",
                                                            picked && scored && !correct && "border-destructive bg-destructive/10",
                                                            !picked && scored && "opacity-60"
                                                        )}
                                                        onClick={() => setAnswers((current) => current.map((value, item) => (item === index ? choiceIndex : value)))}
                                                    >

                                                        <span className={cn(`grid size-5 shrink-0 place-items-center rounded-full border text-[10px]
                                                            font-semibold`, picked ?
                                                        "border-current" : "border-border text-muted-foreground")}>
                                                            {String.fromCharCode(65 * choiceIndex)}
                                                        </span>
                                                        {choice}
                                                    </button>
                                                )
                                            })}
                                        </div>
                                    </fieldset>
                                </li>
                            )
                        })}
                    </ul>
                    <div className="mt-8 flex flex-wrap items-center gap-4 border-t pt-6">
                        {scored ? (
                            <>
                            <p className="text-3xl font-bold tracking-tight">
                                {scored.score}
                                <span className="text-lg font-medium text-muted-foreground">
                                    / {scored.total}
                                </span>
 
                            </p>
                            <p className="text-sm text-muted-foreground">
                                {scored.score === scored.total ? "Perfect score." : "Marked answer show hat to revisit."}
                            </p>
                            <Button type="button" variant="outline" className="ml-auto rounded-full"
                            onClick={retry}
                            >
                                <RotateCcw/>
                                Try again
                            </Button>
                            </>
                        ) : signedIn ? (
                            <>
                            <Button type="button" size="lg" className="rounded-full px-5"
                            isDisabled={mutation.isPending || answered < quiz.questions.length} onClick={() => mutation.mutate()}
                            >
                                {mutation.isPending ? "Scoring." : "Score quiz"}
                            </Button>
                            <p className="text-sm text-muted-foreground">
                                {answered} of {quiz.questions.length} answered
                            </p>
                            </>
                        ): (
                            <Button size="lg" className="rounded-full px-5">
                                <Link href={`/login?next=/article/${slug}`}>Sing in to score</Link>
                            </Button>
                        )}
                    </div>
                </CardContent>  
        </Card>
    )

}