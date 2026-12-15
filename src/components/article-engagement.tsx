"use client";

import { formatDistanceToNowStrict } from "date-fns";
import {
    ArrowUp, Heart, Loader2, MessageCircle, MessageSquarePlus, Reply, ThumbsDown,
    ThumbsUp, Trash2, X
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    createContext,
    use,
    useEffect,
    useRef,
    useState,
    useTransition,
    type SubmitEvent,
    type ReactNode,
} from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { AuthorLink } from "./author-link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button";
import { SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { addComment, deleteComment, reactToArticle, setCommentLike } from "@/lib/actions"
import {
    applyReaction,
    approval,
    countComments,
    insertComment,
    removeComment,
    sortThreads,
    updateComment,
    type ReactionKind,
    type Reactions,
    type ThreadComment,
    type ThreadSort,

} from "@/lib/conversation";

type Viewer = { id: string; name: string; role: "ADMIN" | "WRITER" | "USER" } | null;

type Engagement = {
    articleId: string;
    slug: string;
    authorId: string;
    viewer: Viewer;
    reactions: Reactions;
    react: (kind: ReactionKind) => void;
    threads: ThreadComment[];
    setThreads: (change: (threads: ThreadComment[]) => ThreadComment[]) => void;
    total: number;
    open: (options?: { compose?: boolean; replyTo?: ThreadComment; focus?: string }) => void;
    signIn: (reason: string) => void;
};

const EngagementContext = createContext<Engagement | null>(null);

function useEngagement(): Engagement {
    const value = use(EngagementContext);
    if (!value) throw new Error("Drop article actions is <EngagementProvider");
    return value;
}

export function EngagementProvider({
    articleId,
    slug,
    authorId,
    viewer,
    initialReactions,
    initialThreads,
    children
}: {
    articleId: string;
    slug: string;
    authorId: string;
    viewer: Viewer;
    initialReactions: Reactions;
    initialThreads: ThreadComment[];
    children: ReactNode;
}) {
    const router = useRouter();
    const [reactions, setReactions] = useState(initialReactions);
    const [threads, setThreadState] = useState(initialThreads);
    useEffect(() => {
        setReactions(initialReactions);
        setThreadState(initialThreads);
    }, [initialReactions, initialThreads]);
    const [sheet, setSheet] = useState<{ open: boolean; compose: boolean; replyTo: ThreadComment | null; focus: string | null }>({
        open: false,
        compose: false,
        replyTo: null,
        focus: null,
    })
    const reactionRequest = useRef(0);

    useEffect(() => {
        function fromHash() {
            const hash = window.location.hash;
            if (hash === "#comments" || hash.startsWith("#comment-")) {
                setSheet({ open: true, compose: hash === "#comments", replyTo: null, focus: hash.startsWith("#comment-") ? hash.slice(9) : null })
            }
        }
        const frame = requestAnimationFrame(fromHash);
        window.addEventListener("hashchange", fromHash);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("hashchange", fromHash);
        };
    }, []);

    function signIn(reason: string) {
        toast(reason, {
            action: { label: "Sign in", onClick: () => router.push(`/login?next=${encodeURIComponent(`/article/${slug}#comments`)}`) },
        });
    }


    function react(kind: ReactionKind) {
        if (!viewer) return signIn("Sign in to like or dislike stories");
        const before = reactions;
        const next = applyReaction(before, kind);
        const request = ++reactionRequest.current;
        setReactions(next);
        reactToArticle({ articleId, kind: next.mime })
            .then((result: any) => {
                if (request !== reactionRequest.current) return;
                if (result.ok && result.data) setReactions(result.data);
                else {
                    setReactions(before);
                    if (!result.ok) toast.error(result.error)
                }
            })
            .catch(() => {
                if (request !== reactionRequest.current) return;
                setReactions(before);
                toast.error("Could not save that. Try again. ");
            });
    }


    const value: Engagement = {
        articleId,
        slug,
        authorId,
        viewer,
        reactions,
        react,
        threads,
        setThreads: (change) => setThreadState((current) => change(current)),
        total: countComments(threads),
        open: (options) =>
            setSheet({ open: true, compose: Boolean(options?.compose || options?.replyTo), replyTo: options?.replyTo ?? null, focus: options?.focus ?? null }),
        signIn,
    };

    return (
        <EngagementContext value={value}>
            {children}
            <CommentsSheet
                open={sheet.open}
                compose={sheet.compose}
                replyTo={sheet.replyTo}
                focus={sheet.focus}
                onReplyTo={(replyTo) => setSheet((current) => ({ ...current, compose: true, replyTo }
                ))}
                onOpenChange={(open) => {
                    setSheet((current) => ({
                        ...current,
                        open,
                        compose: open ? current.compose : false,
                        replyTo: open ? current.replyTo : null,
                        focus: open ? current.focus : null,
                    }));
                    if (!open && window.location.hash.startsWith("#comment")) history.replaceState(null,
                        "", window.location.pathname + window.location.search);
                }}
            />
        </EngagementContext>
    );
}
const compact = new Intl.NumberFormat("en", { notation: "compact" });


function ReactionButton({ kind, size = "md", showLabel = false }: { kind: ReactionKind; size?: "sm" | "md" | "lg"; showLabel?: boolean }) {
    const { reactions, react } = useEngagement();
    const active = reactions.mime === kind;
    const count = kind === "LIKE" ? reactions.likes : reactions.dislikes;
    const Icon = kind === "LIKE" ? ThumbsUp : ThumbsDown;
    const label = kind === "LIKE" ? "Like" : "Dislike";
    return (
        <button
            type="button"
            onClick={() => react(kind)}
            aria-pressed={active}
            aria-label={`${label} this story. ${count} ${count === 1 ? "reader" : "readers"}`}
            className={cn(
                `group/react inline-flex items-center justify-center gap-2 rounded-full border
            font-medium tabular-nums transition-[background-color, border-color, color, transform]
            duration-200 ease-out-quart outline-none focus-visible:ring-3
            focus-visible:ring-ring/50 active:scale-95`,
                size === "sm" && "h-9 px-3 text-sm",
                size === "md" && "h-11 px-4 text-sm",
                size === "lg" && "h-12 px-5 text-base",
                active
                    ? kind === "LIKE"
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-foreground hover:border-foreground/30 hover:bg-muted"
                    : "bg-background hover:border-foreground/30 hover:bg-muted",
            )}
        >
            <Icon className={cn("size-[1.1em] transition-transform duration-300 ease-out-expo",
                active && "fill-current motion-safe:scale-110", "group-hover/react-rotate-6")}
                aria-hidden
            />
            {showLabel ? <span>{label}</span> : null}
            <span className={cn("min-w-[1ch]", !showLabel && "text-[0.95em]")}>
                {compact.format(count)}
            </span>
        </button>
    );
};

/** Vertical action beside the article on large screens. */
export function ReactionRail() {
    const { total, open } = useEngagement();
    return (
        <div className="flex flex-col items-center gap-2 rounded-full border bg-card/90 p-1.5
        shadow-sm backdrop-blur">
            <RailReaction kind="LIKE" />
            <RailReaction kind="DISLIKE" />
            <span className="my-1 h-px w-6 bg-border" aria-hidden />
            <RailButton label={`Open comments, ${total}`} onClick={() => open()}>
                <MessageCircle className="size-4.5" aria-hidden />
                <span className="text-[11px] font-semibold tabular-nums">{compact.format(total)}</span>
            </RailButton>
            <RailButton label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
                <ArrowUp className="size-4.5" />
            </RailButton>
        </div>
    );
}


function RailReaction({ kind }: { kind: ReactionKind }) {
    const { reactions, react } = useEngagement();
    const active = reactions.mime === kind;
    const Icon = kind === "LIKE" ? ThumbsUp : ThumbsDown;
    const count = kind === "LIKE" ? reactions.likes : reactions.dislikes;
    return (
        <RailButton
            label={`${kind === "LIKE" ? "Like" : "Dislike"} this story, ${count}`}
            pressed={active}
            onClick={() => react(kind)}
            className={cn(active && (kind === "LIKE" ? "bg-primary text-primary-foreground hover:bg-primary" :
                "bg-foreground text-background hover:bg-foreground"))}
        >
            <Icon className={cn("size-4.5 transition-transform duration-300 ease-out-expo",
                active && "fill-current motion-safe:scale-110")} aria-hidden />
            <span className="text-[11px] font-semibold tabular-nums">{compact.format(count)}</span>
        </RailButton>
    );
}


function RailButton({
    label,
    pressed,
    onClick,
    className,
    children,
}: {
    label: string;
    pressed?: boolean;
    onClick: () => void;
    className?: string;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            aria-label={label}
            title={label}
            aria-pressed={pressed}
            onClick={onClick}
            className={cn(
                `flex size-12 flex-col items-center justify-center gap-0.5 rounded-full
            text-muted-foreground transition-[background-color, color, transform] duration-200
            outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3
            focus-visible:ring-ring/50 active:scale-95`,
                className,
            )}
        >
            {children}
        </button>
    )
}

/** Floating bar for phones and tablets. */
export function MobileActionBar() {
    const { total, open } = useEngagement();
    return (
        <div className="fixed bottom-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1
        rounded-full border bg-card/95 p-1 shadow-lg backdrop-blur sm:bottom-6 lg:hidden">
            <ReactionButton kind="LIKE" size="sm" />
            <ReactionButton kind="DISLIKE" size="sm" />
            <button
                type="button"
                onClick={() => open({ compose: true })}
                className="inline-flex h-9 items-center gap-2 rounded-full bg-foreground px-3.5
            text-sm font-medium text-background transition-transform active:scale-95"
            >
                <MessageCircle className="size-4" aria-hidden />
                <span className="tabular-nums">{total}</span>
                <span className="sr-only">comments, wrtie one</span>
            </button>
        </div>
    );
}

/** End-of-story feedback card: reactions, approval, and a way into the conversation. */
export function StoryFeedback() {
    const { reactions, total, open } = useEngagement();
    const score = approval(reactions);
    const votes = reactions.likes + reactions.dislikes;
    return (
        <section aria-labelledby="feedback-heading" className="relative overflow-hidden
        rounded-3xl border bg-linear-to-br from-primary/[0.07] via-card to-card p-6 sm:p-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 id="feedback-heading" className="text-xl font-semibold tracking-tight
                    sm:text-2xl">
                        Was this story useful?
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {reactions.mime
                            ? "Thanks - your vote shapes what we commission next."
                            : "One tap helps the editors know what to write more of."}
                    </p>
                </div>
                <div className="flex shrink-0 gap-2">
                    <ReactionButton kind="LIKE" size="lg" showLabel />
                    <ReactionButton kind="DISLIKE" size="lg" showLabel />
                </div>
            </div>
            <div className="mt-6 flex flex-col gap-4 border-t pt-5 sm:flex-row sm:items-center
            sm:justify-between">
                <div className="min-w-0 flex-1">
                    {score === null ? (
                        <p className="text-sm text-muted-foreground">No votes yet. Be the first.</p>
                    ) : (
                        <>
                            <div className="flex items-baseline justify-between gap-3 text-sm">
                                <span className="font-medium">{score}% of readers liked this</span>
                                <span className="text-muted-foreground tabular-nums">
                                    {votes} {votes === 1 ? "vote" : "votes"}
                                </span>
                            </div>
                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
                                aria-hidden>
                                <div className="h-full rounded-full bg-primary transition-[width]
                            duration-700 ease-ot-expo" style={{ width: `${score}%` }} />
                            </div>
                        </>
                    )}
                </div>
                <Button type="button" variant="outline" className="h-11 shrink-0 rounded-full px-5"
                    onClick={() => open({ compose: true })}>
                    <MessageSquarePlus aria-hidden />
                    {total ? `Join ${total} ${total === 1 ? "comment" : "comments"}` : "Start the conversation"}
                </Button>
            </div>
        </section>
    );
}

/** Inline preview on the page, Writing and reading the full thread happen in the sidebar */
export function ConversationPreview() {
    const { threads, total, open, viewer } = useEngagement();
    const top = sortThreads(threads, "top").slice(0, 2);
    return (
        <section id="comments" className="scroll-mt-28" aria-labelledby="comments-heading">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h2 id="comments-heading" className="flex items-center gap-2 text-2xl font-semibold
                    tracking-tight">
                        Conversation
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-sm font-medium
                        text-muted-foreground tabular-nums">{total}</span>
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">Question, push back, and notes from readers.</p>
                </div>
                {total > top.length ? (
                    <Button type="button" variant="ghost" className="rounded-full" onClick={() => open()}>
                        View all {total}
                    </Button>
                ) : null}
            </div>

            <button
                type="button"
                onClick={() => open({ compose: true })}
                className="group mt-6 flex w-full items-center gap-3 rounded-2xl border bg-background
            p-3 text-left transition-[border-color,box-shadow] hover:border-primary/40
            hover:shadow-sm focus-visible:ring-3 focus-visible:ring-ring/50
            focus-visible:outline-none"
            >
                <span
                    className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"
                >
                    <MessageSquarePlus className="size-4" aria-hidden />
                </span>
                <span className="flex-1 text-sm text-muted-foreground">
                    {viewer ? `Share a thought, ${viewer.name.split(" ")[0]}..` : "Sign in to share a thought.."}
                </span>
                <span className="rounded-full bg-foreground px-3 py-1.5 text-xs font-medium
                text-background transition-transform group-hover:scale-105">
                    Write a comment
                </span>
            </button>

            {top.length ? (
                <ul className="mt-6 space-y-3">
                    {top.map((comment) => (
                        <li key={comment.id}>
                            <button
                                type="button"
                                onClick={() => open({ focus: comment.id })}
                                className="w-full rounded-2xl border bg-background/60 p-4 text-left
                            transition-colors hover:bg-muted/60 focus-visible:ring-3
                            focus-visible:ring-ring/50 focus-visible:outline-none"
                            >
                                <CommentHeader comment={comment} />
                                <p className="mt-2 line-clamp-3 text-[15px] leading-relaxed">{comment.body}</p>
                                <span className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                                    <span className="inline-flex items-center gap-1">
                                        <Heart className={cn("size-3.5", comment.liked && "fill-primary text-primary")} aria-hidden />
                                        {comment.likes}
                                    </span>
                                    {comment.replies.length ? (
                                        <span className="inline-flex items-center gap-1">
                                            <Reply className="size-3.5" aria-hidden />
                                            {comment.replies.length} {comment.replies.length === 1 ? "reply" : "replies"}
                                        </span>
                                    ) : null}
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="mt-6 rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                    No comments yet. Start the conversation
                </p>
            )}
        </section>
    )
}

function CommentHeader({ comment, linkAuthor = false }: { comment: ThreadComment; linkAuthor?: boolean }) {
    const { authorId, viewer } = useEngagement();
    const badge = comment.author.id === authorId ? "Author" : comment.author.role === "ADMIN" ? "Editor" :
        viewer?.id === comment.author.id ? "You" : null;

    return (
        <div className="flex min-w-0 items-center gap-2.5">
            <Avatar className="size-8">
                {comment.author.image ? <AvatarImage src={comment.author.image} alt="" /> : null}
                <AvatarFallback className="text-xs font-semibold">
                    {comment.author.name.slice(0, 1)}
                </AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 text-sm">
                {linkAuthor && comment.author.name !== "USER" ? (
                    <AuthorLink name={comment.author.name} slug={comment.author.slug} className="truncate font-medium" />
                ) : (
                    <span className="truncate font-medium">{comment.author.name}</span>
                )}
                {badge ? (
                    <span
                        className={cn(
                            "rounded-full px-2 py-px text-[10px] font-semibold tracking-wide uppercase",
                            badge === "Author" ? "bg-primary/12 text-primary" : "bg-muted text-muted-foreground",
                        )}
                    >
                        {badge}
                    </span>
                ) : null}
                <time
                    dateTime={new Date(comment.createdAt).toISOString()}
                    className="text-muted-foreground"
                >
                    {formatDistanceToNowStrict(new Date(comment.createdAt), { addSuffix: true })}
                </time>
            </div>
        </div>
    );
}


function CommentsSheet({
    open,
    compose,
    replyTo,
    focus,
    onReplyTo,
    onOpenChange,
}: {
    open: boolean;
    compose: boolean;
    replyTo: ThreadComment | null;
    focus: string | null;
    onReplyTo: (comment: ThreadComment | null) => void;
    onOpenChange: (open: boolean) => void;
}) {
    const { threads, total, viewer, slug } = useEngagement();
    const [sort, setSort] = useState<ThreadSort>("top");
    const [fresh, setFresh] = useState<string | null>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const sorted = sortThreads(threads, sort);
    const target = fresh ?? focus;


    useEffect(() => {
        if (!open || !target) return;
        const frame = requestAnimationFrame(() => {
            listRef.current?.querySelector(`[data-comment="${target}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
        });
        return () => cancelAnimationFrame(frame);
    }, [open, target]);


    return (
        <SheetContent isOpen={open} onOpenChange={onOpenChange} side="right" className="w-full gap-0 p-0 data-[side=right]:sm:max-w-md
            lg:data-[side=right]:max-w-lg">
                <SheetHeader className="border-b px-5 pt-5 pb-4">
                    <SheetTitle className="size items-center gap-2 text-lg font-semibold">
                        <MessageCircle className="size-5 text-primary" aria-hidden />
                        Conversation
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium
                        text-muted-foreground tabular-nums">
                            {total}
                        </span>
                    </SheetTitle>
                    <SheetDescription>Be kind, be specific, Editors remove abuse</SheetDescription>
                    <div role="radiogroup" aria-label="Sort comments" className="mt-3 inline-flex w-fit
                    rounded-full bg-muted p-0.5 text-xs font-medium">
                        {(["top", "newest"] as const).map((option) => (
                            <button
                                key={option}
                                type="button"
                                role="radio"
                                aria-checked={sort === option}
                                onClick={() => setSort(option)}
                                className={cn(
                                    "rounded-full px-3 py-1.5 capitalize transition-colors",
                                    sort === option ? "bg-background text-foreground shadow-sm" :
                                        "text-muted-foreground hover:text-foreground",
                                )}
                            >
                                {option}
                            </button>
                        ))}
                    </div>
                </SheetHeader>
                <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5
                py-4">
                    {sorted.length ? (
                        <ol className="space-y-5">
                            {sorted.map((thread) => (
                                <li key={thread.id}>
                                    <CommentItem comment={thread} highlight={target === thread.id} onReply={() => onReplyTo(thread)} />
                                    {thread.replies.length ? (
                                        <ol className="mt-3 ml-4 space-y-3 border-l-2 border-primary/15 pl-4">
                                            {thread.replies.map((reply) => (
                                                <li key={reply.id}>
                                                    <CommentItem comment={reply} highlight={target === reply.id}
                                                        onReply={() => onReplyTo(thread)} />
                                                </li>
                                            ))}
                                        </ol>
                                    ) : null}
                                </li>
                            ))}
                        </ol>
                    ) : (
                        <div className="grid h-full place-items-center py-16 text-center">
                            <div>
                                <span className="mx-auto grid size-12 place-items-center rounded-full
                            bg-primary/10 text-primary">
                                    <MessageSquarePlus className="size-5" aria-hidden />
                                </span>
                                <p className="mt-3 font-medium">No comments yet</p>
                                <p className="mt-1 text-sm text-muted-foreground">Start the conversation below</p>
                            </div>
                        </div>
                    )}
                </div>

                <div className="border-t bg-card px-4 pt-3
                pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                    {viewer ? (
                        <Composer
                            key={replyTo?.id ?? "root"}
                            autoFocus={compose}
                            replyTo={replyTo}
                            onCancelReply={() => onReplyTo(null)}
                            onPosted={(comment) => {
                                setFresh(comment.id);
                                if (!comment.parentId) setSort("newest");
                                onReplyTo(null);
                            }}
                        />
                    ) : (
                        <div className="flex items-center justify-between gap-3 rounded-2xl bg-muted/60 p-3 text-sm">
                            <span className="text-muted-foreground">
                                Sign in to comment, reply, and like.
                            </span>
                            <Button  size="sm" className="rounded-full">
                                <Link href={`/login?next=${encodeURIComponent(`/article/${slug}#comments`)}`}>
                                    Sign in
                                </Link>
                            </Button>
                        </div>
                    )}
                </div>
            </SheetContent>
    )
}

function CommentItem({
    comment,
    highlight,
    onReply,
}: {
    comment: ThreadComment;
    highlight: boolean;
    onReply: () => void;
}) {
    const { viewer, setThreads, signIn } = useEngagement();
    const [deleting, startDelete] = useTransition();
    const [confirming, setConfirming] = useState(false);
    const likeRequest = useRef(0);
    const canDelete = viewer && (viewer.id === comment.author.id || viewer.role === "ADMIN");


    function like() {
        if (!viewer) return signIn("Sign in to like comments");
        const before = { liked: comment.liked, likes: comment.likes };
        const liked = !before.liked;
        const request = ++likeRequest.current;
        const settle = (state: { liked: boolean; likes: number }) => {
            if (request === likeRequest.current) setThreads((threads) => updateComment(threads,
                comment.id, (item) => ({ ...item, ...state })));
        };
        settle({ liked, likes: before.likes + (liked ? 1 : -1) });
        setCommentLike({ commentId: comment.id, liked })
            .then((result: any) => {
                if (!result.ok) toast.error(result.error);
                settle(result.ok && result.data ? result.data : before);
            }).catch(() => {
                settle(before);
                toast.error("Could not update the comment reaction. Try again.");
            });
    }

    function remove() {
        startDelete(async () => {
            const result = await deleteComment(comment.id);
            if (!result.ok) {
                toast.error(result.error);
                return;
            }
            setThreads((threads) => removeComment(threads, comment.id));
            toast.success("Comment deleted")
        });
    }

    return (
        <article
            data-comment={comment.id}
            id={`comment-${comment.id}`}
            className={cn("rounded-2xl p-3 transition-colors duration-700", highlight ?
                "bg-primary/8 ring-1 ring-primary/25" : "hover:bg-muted/40", deleting && "opacity-50"
            )}
        >
            <CommentHeader comment={comment} linkAuthor />
            <p className="mt-2 pl-10.5 text-[15px] leading-relaxed wrap-break-word whitespace-pre-line">
                {comment.body}
            </p>
            <div className="mt-2 flex items-center gap-1 pl-9 text-xs">
                <button
                type="button"
                onClick={like}
                aria-pressed={comment.liked}
                aria-label={`${comment.liked ? "Unlike" : "Like"} comment, ${comment.likes}`}
                className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 font-medium tabular-nums transition-colors",
                    comment.liked ? "text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
                >
                    <Heart className={cn("size-3.5 transition-transform  duration-300 ease-out-expo",
                        comment.liked && "fill-current motion-safe:scale-125" )} aria-hidden/>
                        {comment.likes || "Like"}
                </button>

                <button 
                type="button"
                onClick={() => (viewer ? onReply() : signIn("Sign in to reply"))}
                className="inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 font-medium
                text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                    <Reply className="size-3.5" aria-hidden/>
                    Reply
                </button>
                {canDelete ? (
                    confirming ? (
                        <span className="ml-auto inline-flex items-center gap-1">
                            <button type="button" onClick={remove}
                            disabled={deleting}
                            className="h-8 rounded-full px-2.5 font-medium text-destructive hover:bg-destructive/10"
                            >
                                {deleting ? "Deleting" : "Delete"}
                            </button>
                            <button type="button" onClick={() => setConfirming(false)}
                            className="h-8 rounded-full px-2.5 text-muted-foreground hover:bg-muted"
                            >
                                Keep
                            </button>
                        </span>

                    ) : (
                        <button
                        type="button"
                        onClick={() => setConfirming(true)}
                        aria-label="Delete comment"
                        className="ml-auto grid size-8 place-items-center rounded-full
                        text-muted-foreground transition-colors hover:bg-destructive
                        hover:text-destructive"
                        >
                            <Trash2 className="size-2.5" aria-hidden />
                        </button>
                    )
                ) : null}
            </div>
        </article>
    )
}


function Composer({
    autoFocus,
    replyTo,
    onCancelReply,
    onPosted,
}: {
    autoFocus: boolean;
    replyTo: ThreadComment | null;
    onCancelReply: () => void;
    onPosted: (comment: ThreadComment) => void;
}) {
    const { articleId, viewer, setThreads } = useEngagement();
    const [body, setBody] = useState("");
    const [pending, startTransition] = useTransition();
    const ready = body.trim().length >= 2 && !pending;



    function submit(event?: SubmitEvent<HTMLFormElement>){
        event?.preventDefault();
        if (!ready) return;
        startTransition(async () => {
            const result = await addComment({ articleId, body, parentId: replyTo?.id ?? null});
            if (!result.ok || !result.data) {
                toast.error(result.ok ? "Could not post that" : result.error);
                return;
            }
            const comment = result.data.comment;
            setThreads((threads) => insertComment(threads, comment));
            setBody("");
            onPosted(comment);
            toast.success(replyTo ? "Reply posted" : "Comment posted");
        });
    }

    return (
        <form onSubmit={submit}>
            {replyTo ? (
                <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-primary/8
                px-3 py-2 text-xs">
                    <span className="min-w-0 truncate">
                        Replying to <span className="font-semibold">{replyTo.author.name}</span>
                        <span className="text-muted-foreground">-'{replyTo.body.slice(0, 60)}{replyTo.body.length > 60 ? "_" : ""}'</span>
                    </span>
                    <button type="button"
                    onClick={onCancelReply} aria-label="Cancel reply"
                    className="grid size-6 shrink-0 place-items-center rounded-full hover:bg-background">
                        <X className="size-3.5" aria-hidden/>
                    </button>
                </div>
            ) : null}
            <div className="rounded-2xl border bg-background transition-[border-color,box-shadow]
            focus-within:border-primary/50 focus-within:ring-3 focus-within:ring-primary/10">
                <label htmlFor="comment-body" className="sr-only">
                    {replyTo ? `Reply to ${replyTo.author.name}` : "Write a comment"}
                </label>
                <textarea
                id="comment-body"
                autoFocus={autoFocus}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) submit();
                }}
                placeholder={
                    replyTo
                        ? `Reply to ${replyTo.author.name}...`
                        : `What do you think, ${viewer?.name.split(" ")[0] ?? "reader"}?`
                }
                    maxLength={2000}
                    rows={2}
                    className="field-sizing-content block max-h-48 min-h-16 w-full resize-none
                    bg-transparent px-3.5 pt-3 text-[15px] leading-relaxed outline-none
                    placeholder:text-muted-foreground"
                />
                <div  className="flex items-center justify-between gap-3 px-3 pb-2.5">
                    <span className={cn("text-[11px] tabular-nums", body.length > 1800 ?
                        "text-destructive" : "text-muted-foreground"
                    )}>
                        {body.length ? `${body.length}/2000` : "*/Ctrl + Enter to post"}
                    </span>
                    <Button type="submit" size="sm" className="rounded-full px-4" isDisabled={!ready}>
                        {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
                        {pending ? "Posting" : replyTo ? "Reply" : "Post"}
                    </Button>
                </div>
            </div>
        </form>
    )
}