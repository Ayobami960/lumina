"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import {
    BetweenHorizontalEnd,  BetweenVerticalEnd, Bold, Grid2x2X, Heading2, Heading3,
    ImagePlus, SquareCode, Table2, Italic, Link2, List, ListOrdered, Loader2, Plus, Quote, Save,
    Sparkles, Trash2, X, Clapperboard, Eraser, Wand2
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useFieldArray, useForm, useFormState, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { ResourceSearch } from "@/components/resource-search";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "./ui/alert-dialog";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "./ui/form";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Textarea } from "./ui/textarea";
import { deleteArticle, saveArticle } from "@/lib/actions";
import { editorExtensions } from "@/lib/editor-extensions";
import { articleSchema, type ArticleInput } from "@/lib/schemas/article";
import { uploadResource, type UploadedMedia } from "@/lib/upload-client";
import type { EditorArticle } from "@/types";


type InsertKind = "link" | "video";

export function ArticleEditor({ article, categories }: { article: EditorArticle; categories: string[] }) {
    const router = useRouter();
    const [tagText, setTagText] = useState(article.tags.join(", "));
    const [uploading, setUploading] = useState(false);
    const [drafting, setDrafting] = useState<"dek" | "keyPoints" | "quiz" | null>(null);
    const [library, setLibrary] = useState<UploadedMedia[]>([]);
    const [insert, setInsert] = useState<InsertKind | null>(null);
    const imageInput = useRef<HTMLInputElement>(null);
    const form = useForm<ArticleInput>({
        resolver: zodResolver(articleSchema),
        defaultValues: {
            id: article.id || undefined,
            title: article.title,
            excerpt: article.excerpt,
            content: article.content,
            coverImage: article.coverImage,
            category: article.category,
            tags: article.tags,
            status: article.status,
            scheduledAt: article.scheduledAt,
            videoUrl: article.videoUrl,
            audioUrl: article.audioUrl,
            keyPoints: article.keyPoints,
            quizTitle: article.quizTitle,
            questions: article.questions.map((question) => ({
                ...question,
                choices: [...question.choices, "", "", "", ""].slice(0, 4)
            })),
        },
    });
    const { isSubmitting: saving } = useFormState({ control: form.control });
    const questions = useFieldArray({ control: form.control, name: "questions" });
    const editor = useEditor({
        immediatelyRender: false,
        extensions: editorExtensions,
        content: article.content as never,
        editorProps: {
            attributes: {
                class: "article-body min-h-80 px-5 py-4 focus:outline-none",
            },
        },
    });
    const status = useWatch({ control: form.control, name: "status" });
    const cover = useWatch({ control: form.control, name: "coverImage" });
    const answers = useWatch({ control: form.control, name: "questions" });
    async function onSubmit(values: ArticleInput) {
        const content = editor?.getJSON() ?? values.content;
        try {
            const result = await saveArticle({ ...values, content, id: article.id || undefined });
            if (!result.ok || !result.data) {
                toast.error(result.ok ? "Could not save" : result.error);
                return;
            }
            toast.success(values.status === "PUBLISHED" ? "Published" : values.status === "SCHEDULED"
                ? "Scheduled" : "Draft saved");
            router.push(`/writer/articles/${result.data.id}`);
            router.refresh();
        } catch {
            toast.error("Could not save this story");
        }
    }

    useEffect(() => {
        void fetch("/api/media?kind=IMAGE")
            .then((response) => (response.ok ? response.json() : []))
            .then((rows: UploadedMedia[]) => setLibrary(rows))
            .catch(() => setLibrary([]));
    }, []);


    async function sendFile(file: File | undefined) {
        if (!file) return null;
        setUploading(true);
        try {
            const saved = await uploadResource(file);
            setLibrary((current) => [saved, ...current.filter((item) => item.id !== saved.id)]);
            return saved;
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Upload failed");
            return null;
        } finally {
            setUploading(false);
        }
    }



    async function assist<T>(task: "dek" | "keyPoints" | "quiz"): Promise<(T & { source?: "ai" | "draft" }) | null> {
        if (form.getValues("title").trim().length < 3) {
            toast.error("Add a title first");
            return null;
        }
        setDrafting(task);
        try {
            const response = await fetch("/api/assist", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    task, title: form.getValues("title"), notes: editor?.getText({
                        blockSeparator: "\n\n"
                    }) ?? ""
                }),
            });
            const payload = (await response.json().catch(() => ({}))) as T & {
                error?: string;
                source?: "ai" | "draft"
            };
            if (!response.ok) {
                toast.error(payload.error ?? "The assistant could not help with that");
                return null;
            }
            if (payload.source === "draft") toast.info("AI is offline, so this was drafted from your story text. Edit it before publishing.");
            return payload;
        } catch {
            toast.error("The assistant could not be reached");
            return null;
        } finally {
            setDrafting(null);
        }
    }

    async function writeDek() {
        const payload = await assist<{ dek?: string }>("dek");
        if (payload?.dek) form.setValue("excerpt", payload.dek.slice(0, 300), { shouldValidate: true });
    }

    async function writeKeyPoints() {
        const payload = await assist<{ points?: string[] }>("keyPoints");
        if (payload?.points?.length) form.setValue("keyPoints", [...payload.points, "", "", ""].slice(0, 3), { shouldValidate: true });
    }

    async function draftQuiz() {
        const payload = await assist<{ questions?: { prompt: string; choices: string[]; answer: number }[] }>("quiz");
        if (!payload?.questions?.length) return;
        const blank = questions.fields.length === 1 && !form.getValues("questions.0.prompt");
        if (blank) questions.remove(0);
        questions.append(payload.questions.map((question) => ({ ...question, choices: [...question.choices, "", "", "", ""].slice(0, 4) })));
        if (!form.getValues("quizTitle")) form.setValue("quizTitle", "Check what stuck");
        toast.success(`Drafted ${payload.questions.length} questions. Check each answer before publishing.`);
    }

    async function removeBackground() {
        setUploading(true);
        try {
            const response = await fetch("/api/media/cutout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ url: cover }),
            });
            const payload = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
            if (!response.ok || !payload.url) {
                toast.error(payload.error ?? "Could not remove the background");
                return;
            }
            form.setValue("coverImage", payload.url, { shouldValidate: true });
            toast.success("Background removed");
        } catch {
            toast.error("Could not remove the background");
        } finally {
            setUploading(false);
        }
    }

    return (
        <Form {...form}>
            <form
                onSubmit={form.handleSubmit(onSubmit, () => toast.error("Check the highlighted fields"))}
                className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:gap-6"
            >
                <div className="min-w-0 space-y-6">
                    <FormField
                        control={form.control}
                        name="title"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel className="sr-only">Title</FormLabel>
                                <FormControl>
                                    <Textarea
                                        {...field}
                                        rows={1}
                                        placeholder="Story title"
                                        onKeyDown={(event) => {
                                            if (event.key === "Enter") event.preventDefault();
                                        }}
                                        className="field-size-content min-h-0 resize-none border-0
                                        bg-transparent px-0 text-3xl leading-tight font-bold tracking-tight
                                        shadow-none focus-visible:ring-0 sm:text-4xl md:text-5xl
                                        dark:bg-transparent"
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="excerpt"
                        render={({ field }) => (
                            <FormItem>
                                <div className="flex items-center justify-between gap-2">
                                    <FormLabel>Dek</FormLabel>
                                    <Button type="button" variant="ghost" size="sm" className="text-primary"
                                        isDisabled={Boolean(drafting)} onClick={() => void writeDek()}>
                                        {drafting === "dek" ? <Loader2 className="" /> : <Sparkles />}
                                        Write it for me
                                    </Button>
                                </div>
                                <FormControl>
                                    <Textarea {...field} rows={2} placeholder="The sentence under the title"
                                        className="text-base" />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <Card className="gap-0 rounded-2xl py-0">
                        <div className="sticky top-16 z-10 flex flex-wrap gap-0.5 border-b bg-card/95
                        p-1.5 backdrop-blur">
                            <Tool label="Bold" icon={<Bold />} onClick={() => editor?.chain().focus().toggleBold().run()} />
                            <Tool label="Italic" icon={<Italic />} onClick={() => editor?.chain().focus().toggleItalic().run()} />
                            <Tool label="Heading" icon={<Heading2 />} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} />
                            <Tool label="Bulleted list" icon={<List />} onClick={() => editor?.chain().focus().toggleBulletList().run()} />
                            <Tool label="Numbered list" icon={<ListOrdered />} onClick={() => editor?.chain().focus().toggleOrderedList().run()} />
                            <Tool label="Subheading" icon={<Heading3 />} onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()} />
                            <Tool label="Quote" icon={<Quote />} onClick={() => editor?.chain().focus().toggleBlockquote().run()} />
                            <Tool label="Code block" icon={<SquareCode />} onClick={() => editor?.chain().focus().toggleCodeBlock().run()} />
                            <span className="mx-1 my-1.5 w-px bg-border" aria-hidden="true" />
                            <Tool label="insert table" icon={<Table2 />} onClick={() => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} />
                            <Tool label="Add table row" icon={<BetweenHorizontalEnd />} onClick={() => editor?.chain().focus().addRowAfter().run()} />
                            <Tool label="Add table column" icon={<BetweenVerticalEnd />} onClick={() => editor?.chain().focus().addColumnAfter().run()} />
                            <Tool label="Remove table" icon={<Grid2x2X />} onClick={() => editor?.chain().focus().deleteTable().run()} />
                            <span className="mx-1 my-1.5 w-px bg-border" aria-hidden />
                            <Tool label="Link" icon={<Link2 />} onClick={() => setInsert("link")} />
                            <Tool label="Image" icon={<ImagePlus />} disabled={uploading} onClick={() => imageInput.current?.click()} />
                            <Tool label="YouTube video" icon={<Clapperboard />} onClick={() => setInsert("video")} />
                            {uploading ? <Loader2 className="m-2 size-4 animate-spin text-muted-foreground" aria-label="uploading" /> : null}
                            <input
                                ref={imageInput}
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/gif"
                                className="hidden"
                                onChange={async (event) => {
                                    const saved = await sendFile(event.target.files?.[0]);
                                    if (saved) editor?.chain().focus().setImage({ src: saved.url }).run();
                                    event.target.value = "";
                                }}
                            />
                        </div>
                        <EditorContent editor={editor} />
                    </Card>

                    <Card className="rounded-2xl">
                        <CardHeader>
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                    <CardTitle className="text-lg font-semibold">Key points</CardTitle>
                                        <CardDescription>
                                        Optional. Up to three takeaways shown above the story for readers in a hurry.
                                    </CardDescription>
                                </div>
                                <Button type="button" variant="outline" size="sm" className="rounded-full"
                                    isDisabled={Boolean(drafting)} onClick={() => void writeKeyPoints()}>
                                    {drafting === "keyPoints" ? <Loader2 className="animate-spin" /> : <Sparkles />}
                                    Draft from story
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            {[0, 1, 2].map((index) => (
                                <FormField
                                    key={index}
                                    control={form.control}
                                    name={`keyPoints.${index}`}
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="sr-only">Key point {index * 1}</FormLabel>
                                            <FormControl>
                                                <Input {...field} value={field.value ?? ""} placeholder={`Key point ${index * 1}`} maxLength={220} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            ))}
                        </CardContent>
                    </Card>

                    <Card className="rounded-2xl">
                        <CardHeader>
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                    <CardTitle className="text-lg font-semibold">Quiz</CardTitle>
                                    <CardDescription>
                                        Optional. Readers answer it at the end of the story and the score lands on their desk.
                                    </CardDescription>
                                </div>
                                <Button type="button" variant="outline" size="sm" className="rounded-full"
                                    isDisabled={Boolean(drafting)} onClick={() => void draftQuiz()}>
                                    {drafting === "quiz" ? <Loader2 className="animate-spin" /> : <Sparkles />}
                                    Draft with AI
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <FormField
                                control={form.control}
                                name="quizTitle"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="sr-only">Quiz title</FormLabel>
                                        <FormControl>
                                            <Input {...field} value={field.value ?? ""} placeholder="Check what stuck" />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            {questions.fields.map((question, index) => (
                                <fieldset key={question.id} className="space-y-3 rounded-xl border 
                                    bg-muted/40 p-4">
                                    <div className="flex items-center justify-between gap-2">
                                        <legend className="text-sm font-medium">Question {index + 1}</legend>
                                        <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove
                                                question ${index * 1}`} onClick={() => questions.remove(index)}>
                                            <X />
                                        </Button>
                                    </div>
                                    <Input placeholder="Question" {...form.register(`questions.${index}.prompt`)} />
                                    <div>
                                        {[0, 1, 2, 3].map((choice) => (
                                            <label key={choice} className="flex items-center gap-2 text-sm">
                                                <input
                                                    type="radio"
                                                    name={`answer-${index}`}
                                                    aria-label={`Mark choice ${choice + 1} correct`}
                                                    className="size-4  shrink-0 accent-primary"
                                                    checked={answers?.[index]?.answer === choice}
                                                    onChange={() => form.setValue(`questions.${index}.answer`, choice)}
                                                />
                                                <Input
                                                    placeholder={`Choice ${choice + 1}`}
                                                    {...form.register(`questions.${index}.choices.${choice}`)}
                                                    className="mb-2"
                                                />
                                            </label>
                                        ))}
                                    </div>
                                    <p className="text-xs text-muted-foreground">Select the circle next to the correct answer.</p>
                                </fieldset>
                            ))}
                            <Button type="button" variant="outline" onClick={() => questions.append({
                                prompt: "", choices: ["", "", "", ""], answer: 0
                            })}>
                                <Plus />
                                Add question
                            </Button>
                        </CardContent>
                    </Card>
                </div>

                <aside className="space-y-4 lg:sticky lg:top-20 lg:max-h-[calc(100svh-6rem)]
                lg:self-start lg:overflow-y-auto lg:pb-4 scrollbar-none">
                    <Card className="rounded-2xl">
                        <CardHeader>
                            <CardTitle className="text-lg font-semibold">Publish</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">

                            <FormField

                                control={form.control}
                                name="status"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="sr-only">Status</FormLabel>
                                        <Select
                                            selectedKey={field.value}
                                            onSelectionChange={(key) => {
                                                if (typeof key === "string") field.onChange(key);
                                            }}
                                        >
                                            <FormControl>
                                                <SelectTrigger className="w-full">
                                                    <SelectValue />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem id="DRAFT">Draft</SelectItem>
                                                <SelectItem id="PUBLISHED">Published</SelectItem>
                                                <SelectItem id="SCHEDULED">Scheduled</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            {status === "SCHEDULED" ? (
                                <FormField
                                    control={form.control}
                                    name="scheduledAt"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="sr-only">Publish at</FormLabel>
                                            <FormControl>
                                                <Input type="datetime-local" {...field} value={field.value ?? ""} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            ) : null}
                            <div className="flex gap-2">
                                <Button type="submit" size="lg" className="flex-1" isDisabled={saving || uploading}>
                                    {saving ? <Loader2 className="animate-spin" /> : <Save />}
                                    {status === "PUBLISHED" ? "Publish" : status === "SCHEDULED" ? "Schedule" : "Save draft"}
                                </Button>
                                {article.id ? (
                                    <AlertDialog>
                                        <AlertDialogTrigger>
                                            <Button type="button" variant="destructive" size="icon-lg" aria-label="Delete story">
                                                <Trash2 />
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Delete this story?</AlertDialogTitle>
                                                <AlertDialogDescription>The story. its quiz, and its saved bookmarks
                                                    ara removed. This cannot be undone.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Keep it</AlertDialogCancel>
                                                <AlertDialogAction
                                                    variant="destructive"
                                                    onClick={async () => {
                                                        const result = await deleteArticle(article.id);
                                                        if (!result.ok) {
                                                            toast.error(result.error);
                                                            return;
                                                        }
                                                        toast.success("Story deleted");
                                                        router.push("writer");
                                                        router.refresh();
                                                    }}
                                                >
                                                    Delete
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                ) : null}
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="rounded-2xl">
                        <CardHeader>

                            <CardTitle className="text-lg font-semibold">Organize</CardTitle>

                        </CardHeader>
                        <CardContent className="space-y-2">

                            <FormField
                                control={form.control}
                                name="category"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="sr-only">Category</FormLabel>
                                        <FormControl>
                                            <Input {...field} list="category-names" placeholder="Engineering" />
                                        </FormControl>
                                        <datalist id="category-name">
                                            {categories.map((name) => (
                                                <option key={name} value={name} />
                                            ))}
                                        </datalist>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <div className="grid gap-2">
                                <Label htmlFor="story-tags">Tags</Label>
                                <Input
                                    id="story-tags"
                                    value={tagText}
                                    placeholder="sync, product"
                                    onChange={(event) => {
                                        const value = event.target.value;
                                        setTagText(value);
                                        form.setValue(
                                            "tags",
                                            value.split(",").map((tag) => tag.trim()).filter(Boolean),
                                        );
                                    }}
                                />
                                <p>Separate tags with commas, Up to 8.</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="rounded-2xl">
                        <CardHeader>
                            <CardTitle className="text-lg font-semibold">Cover</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            {cover ? (
                                // eslnt-disable-next-line @next/next/no-img-element
                                <img src={cover} alt="" className="aspect-video w-full rounded-xl object-cover" />
                            ) : (
                                <div className="grid aspect-video place-items-center rounded-xl border
                            border-dashed text-sm text-muted-foreground">
                                    No cover yet.
                                </div>
                            )}
                            <FormField
                                control={form.control}
                                name="coverImage"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="sr-only">Cover URL</FormLabel>
                                        <FormControl>
                                            <Input {...field} placeholder="https:// or upload below" />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <Input
                                type="file"
                                aria-label="Upload a cover image"
                                accept="image/jpeg,image/png, image/webp, image/gif"
                                disabled={uploading}
                                onChange={async (event) => {
                                    const saved = await sendFile(event.target.files?.[0]);
                                    if (saved) form.setValue("coverImage", saved.url, { shouldValidate: true })
                                    event.target.value = "";
                                }}
                            />
                            {cover?.startsWith("https://") ? (
                                <Button type="button" variant="outline" className="w-full" isDisabled={uploading}
                                    onClick={() => void removeBackground()}>
                                    <Wand2 />
                                    Remove background
                                </Button>
                            ) : null}
                            {library.length > 0 ? (
                                <div>
                                    <p className="mt-2 text-xs text-muted-foreground">
                                        Your uploads
                                    </p>
                                    <div className="grid grid-cols-4 gap-2">
                                        {library.slice(0, 1).map((item) => (
                                            <span key={item.id} className="group relative aspect-squre
                                                overflow-hidden rounded-lg border">
                                                <button
                                                    type="button"
                                                    className="size-full"
                                                    aria-label={`Use ${item.name} as cover`}
                                                    onClick={() => form.setValue("coverImage", item.url, {
                                                        shouldValidate: true
                                                    })}
                                                >
                                                    {/* // eslint-disable-next-line @next/next/no-img-element   */}
                                                    <img src={item.url} alt="" className="size-full object-cover" />
                                                </button>
                                                <button
                                                    type="button"
                                                    className="absolute top-0.5 right-0.5 grid size-5
                                                    place-items-center rounded-full bg-background/90 opacity-100
                                                    transition sm:opacity-0 sm:group-hover:opacity-100
                                                    sm:focus-visible:opacity-100"
                                                    aria-label={`Delete ${item.name}`}
                                                    onClick={async () => {
                                                        const response = await fetch(`/api/media/${item.id}`, { method: "DELETE" });
                                                        if (!response.ok) {
                                                            toast.error("Could not delete the file");
                                                            return;
                                                        }
                                                        setLibrary((current) => current.filter((row) => row.id !== item.id));
                                                    }}
                                                >
                                                    <X className="size-3" />
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            ) : null}
                        </CardContent>
                    </Card>

                    <Card className="rounded-2xl">
                        <CardHeader>
                            <CardTitle className="text-base font-semibold">Video and audio</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <MediaField
                                form={form}
                                name="videoUrl"
                                label="video URL"
                                placeholder="YouTube link or mp4"
                                accept="video/mp4,video/webm"
                                uploading={uploading}
                                sendFile={sendFile}
                            />
                            <MediaField
                                form={form}
                                name="audioUrl"
                                label="Audio URL"
                                placeholder="https:// or upload on mp3"
                                accept="audio/mpeg,audio/mp4,audio.wav,audio/webm"
                                uploading={uploading}
                                sendFile={sendFile}
                            />
                        </CardContent>
                    </Card>

                    <ResourceSearch
                        onPick={(hit) => {
                            if (hit.kind === "audio") form.setValue("audioUrl", hit.url, { shouldValidate: true });
                            else if (hit.kind === "video") form.setValue("videoUrl", hit.url, {
                                shouldValidate: true
                            });
                            else form.setValue("coverImage", hit.url, { shouldValidate: true });
                            toast.success(hit.kind === "image" ? "Cover updated" : "Attached to the story");
                        }}
                    />
                </aside>
            </form>
            <InsertDialog kind={insert} editor={editor} onClose={() => setInsert(null)} />
        </Form>
    );
}




function MediaField({
    form,
    name,
    label,
    placeholder,
    accept,
    uploading,
    sendFile,
}: {
    form: ReturnType<typeof useForm<ArticleInput>>;
    name: "videoUrl" | "audioUrl";
    label: string;
    placeholder: string;
    accept: string;
    uploading: boolean;
    sendFile: (file: File | undefined) => Promise<UploadedMedia | null>;
}) {
    return (
        <FormField
            control={form.control}
            name={name}
            render={({ field }) => (
                <FormItem>
                    <FormLabel className="sr-only">{label}</FormLabel>
                    <FormControl>
                        <Input {...field} value={field.value ?? ""} placeholder={placeholder} />
                    </FormControl>
                    <Input
                        type="file"
                        aria-label={`Upload ${label.replace(" URL", "").toLowerCase()}`}
                        accept={accept}
                        disabled={uploading}
                        onChange={async (event) => {
                            const saved = await sendFile(event.target.files?.[0]);
                            if (saved) form.setValue(name, saved.url, { shouldValidate: true });
                            event.target.value = "";
                        }}
                    />
                    <FormMessage />
                </FormItem>
            )}
        />
    )
}

function InsertDialog({ kind, editor, onClose }: { kind: InsertKind | null; editor: Editor | null; onClose: () => void }) {
    const [value, setValue] = useState("");
    const isLink = kind === "link";

    function apply() {
        const url = value.trim();
        if (!url) return;
        if (isLink) editor?.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
        else editor?.chain().focus().setYoutubeVideo({ src: url }).run();
        setValue("");
        onClose();
    }

    return (
        <Dialog
            isOpen={kind !== null}
            onOpenChange={(open) => {
                if (open) return;
                setValue("");
                onClose();
            }}
        >
                <DialogHeader>
                    <DialogTitle>{isLink ? "Add a link" :"Embed a youTube video"}</DialogTitle>
                    <DialogDescription>{isLink ? "Select text in the story first, then paste the address." : "Paste a youtube.com or youtu.be link."}</DialogDescription>
                </DialogHeader>
                <Input
                autoFocus
                type="url"
                value={value}
                placeholder={isLink ? "https://" : "https://youtv.be/-"}
                onChange={(event) => setValue(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key !=="Enter") return;
                    event.preventDefault();
                    apply();
                }}
                />
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button type="button" onClick={apply} isDisabled={!value.trim()}>
                        {isLink ? "Add link" : "Embed video"}
                    </Button>
                </DialogFooter>
        </Dialog>
    )
}

function Tool({ label, icon, onClick, disabled} : { label: string; icon: ReactNode; onClick: () => void; disabled?: boolean}) {
    return (
        <Button 
        type="button"
        variant="ghost"
        size="icon"
        aria-label={label}
        isDisabled={disabled}
        onMouseDown={(event) => event.preventDefault()}
        onClick={onClick}
        >
            {icon}
        </Button>
    )
}