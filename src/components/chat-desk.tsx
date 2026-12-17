"use client";

import { formatDistanceToNowStrict } from "date-fns";
import {
  ArrowUp,
  BookOpen,
  Check,
  Compass,
  Copy,
  Expand,
  Flame,
  HelpCircle,
  MessageSquare,
  PenLine,
  RotateCcw,
  SlidersHorizontal,
  Square,
  SquarePen,
  Sparkles,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  error?: boolean;
};

type Thread = {
  id: string;
  title: string;
  updatedAt: string;
};

type CatalogStory = {
  slug: string;
  title: string;
  coverImage: string;
  categorySlug: string;
  categoryName: string;
  minutes: number;
  authorName: string;
};

type Catalog = {
  ai: boolean;
  sections: { slug: string; name: string; count: number }[];
  stories: CatalogStory[];
};

type Length = "quick" | "any" | "deep";
type Prefs = {
  topics: string[];
  length: Length;
  learned: Record<string, number>;
};
type View = "chat" | "threads" | "tune";
type Starter = { text: string; icon: ReactNode };

const PREFS_KEY = "lumina:chat-prefs";
const blankPrefs: Prefs = { topics: [], length: "any", learned: {} };
const prefListeners = new Set<() => void>();

function subscribePrefs(listener: () => void) {
  prefListeners.add(listener);
  window.addEventListener("storage", listener);

  return () => {
    prefListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function getPrefsSnapshot() {
  try {
    return window.localStorage.getItem(PREFS_KEY) ?? "";
  } catch {
    return "";
  }
}

function readPrefs(raw: string): Prefs {
  try {
    const value = JSON.parse(raw) as Partial<Prefs>;
    const topics = Array.isArray(value.topics)
      ? value.topics
          .filter((topic): topic is string => typeof topic === "string")
          .slice(0, 12)
      : [];

    const length: Length =
      value.length === "quick" || value.length === "deep"
        ? value.length
        : "any";

    const learned: Record<string, number> = {};
    if (value.learned && typeof value.learned === "object") {
      for (const [slug, count] of Object.entries(value.learned)) {
        if (
          typeof slug === "string" &&
          typeof count === "number" &&
          Number.isFinite(count) &&
          count >= 0
        ) {
          learned[slug] = Math.min(10_000, Math.floor(count));
        }
      }
    }

    return { topics, length, learned };
  } catch {
    return blankPrefs;
  }
}

let accountSync = false;
let syncTimer: number | undefined;
let prefsRequest: Promise<void> | null = null;

function savePrefs(prefs: Prefs, sync = true) {
  const safePrefs: Prefs = {
    topics: [...new Set(prefs.topics)].slice(0, 12),
    length: prefs.length,
    learned: Object.fromEntries(
      Object.entries(prefs.learned).slice(0, 30).map(([slug, count]) => [
        slug,
        Math.max(0, Math.min(10_000, Math.floor(count))),
      ]),
    ),
  };

  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(safePrefs));
  } catch {
    // Preferences remain usable for this render even if storage is unavailable.
  }

  prefListeners.forEach((listener) => listener());

  if (!sync || !accountSync) return;

  if (syncTimer !== undefined) window.clearTimeout(syncTimer);
  syncTimer = window.setTimeout(() => {
    void fetch("/api/chat/prefs", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(safePrefs),
    }).catch(() => undefined);
  }, 500);
}

function loadAccountPrefs() {
  prefsRequest ??= fetch("/api/chat/prefs")
    .then(async (response) => {
      if (!response.ok) return null;
      return (await response.json()) as {
        signedIn: boolean;
        prefs: Prefs | null;
      };
    })
    .then((data) => {
      if (!data?.signedIn) return;

      accountSync = true;
      if (data.prefs) {
        savePrefs(readPrefs(JSON.stringify(data.prefs)), false);
        return;
      }

      const local = readPrefs(getPrefsSnapshot() || "{}");
      if (
        local.topics.length ||
        local.length !== "any" ||
        Object.keys(local.learned).length
      ) {
        savePrefs(local);
      }
    })
    .catch(() => undefined);

  return prefsRequest;
}

function sentTopics(prefs: Prefs) {
  const learned = Object.entries(prefs.learned)
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([slug]) => slug);

  return [...new Set([...prefs.topics, ...learned])].slice(0, 12);
}

let catalogRequest: Promise<Catalog | null> | null = null;

function loadCatalog() {
  catalogRequest ??= fetch("/api/chat?catalog=1")
    .then(async (response) => {
      if (!response.ok) return null;
      return (await response.json()) as Catalog;
    })
    .catch(() => null);

  return catalogRequest;
}

async function fetchThreads(signal?: AbortSignal) {
  const response = await fetch("/api/chat", { signal });
  if (!response.ok) return null;
  const data = (await response.json()) as { threads?: Thread[] };
  return Array.isArray(data.threads) ? data.threads : null;
}

async function fetchMessages(id: string, signal?: AbortSignal) {
  const response = await fetch(
    `/api/chat?thread=${encodeURIComponent(id)}`,
    { signal },
  );
  if (!response.ok) return null;

  const data = (await response.json()) as {
    messages?: { role: string; content: string }[];
  };

  return (data.messages ?? []).filter(
    (item): item is ChatMessage =>
      (item.role === "user" || item.role === "assistant") &&
      typeof item.content === "string",
  );
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 5) return "Up late?";
  if (hour < 12) return "Good morning.";
  if (hour < 18) return "Good afternoon.";
  return "Good evening.";
}

function short(title: string, max = 34) {
  return title.length > max
    ? `${title.slice(0, max - 1).trimEnd()}…`
    : title;
}

export function ChatDesk({
  variant,
  initialThreadId,
  initialPrompt,
  pageSlug,
  onClose,
}: {
  variant: "widget" | "page";
  initialThreadId?: string;
  initialPrompt?: string;
  pageSlug?: string;
  onClose?: () => void;
}) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [threadId, setThreadId] = useState<string | null>(initialThreadId ?? null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState(initialPrompt ?? "");
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<View>("chat");
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [mode, setMode] = useState<"ai" | "library" | null>(null);
  const [detached, setDetached] = useState<string | null>(null);
  const [copied, setCopied] = useState<number | null>(null);

  const prefsRaw = useSyncExternalStore(
    subscribePrefs,
    getPrefsSnapshot,
    () => "",
  );
  const prefs = prefsRaw ? readPrefs(prefsRaw) : blankPrefs;

  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const pending = useRef<AbortController | null>(null);
  const busyRef = useRef(false);

  const bySlug = new Map<string, CatalogStory>(
    (catalog?.stories ?? []).map((story) => [story.slug, story]),
  );
  const contextSlug =
    pageSlug && detached !== pageSlug && bySlug.has(pageSlug)
      ? pageSlug
      : undefined;
  const contextStory = contextSlug ? bySlug.get(contextSlug) : undefined;
  const storyCount = catalog?.stories.length ?? 0;
  const answeredBy = mode ?? (catalog ? (catalog.ai ? "ai" : "library") : null);

  const refreshThreads = useCallback(async (signal?: AbortSignal) => {
    const rows = await fetchThreads(signal).catch(() => null);
    if (rows) setThreads(rows);
    return rows;
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    void loadAccountPrefs();
    void loadCatalog().then((value) => {
      if (!controller.signal.aborted && value) setCatalog(value);
    });

    void (async () => {
      const rows = await fetchThreads(controller.signal).catch(() => null);
      if (!rows || controller.signal.aborted) return;
      setThreads(rows);

      if (initialPrompt && initialThreadId) {
        inputRef.current?.focus();
        return;
      }

      const selectedId = initialThreadId &&
        rows.some((thread) => thread.id === initialThreadId)
        ? initialThreadId
        : variant === "page"
          ? rows[0]?.id
          : undefined;

      if (!selectedId) return;

      setThreadId(selectedId);
      const loaded = await fetchMessages(selectedId, controller.signal).catch(
        () => null,
      );
      if (loaded && !controller.signal.aborted) setMessages(loaded);
    })();

    return () => {
      controller.abort();
      pending.current?.abort();
    };
  }, [initialThreadId, initialPrompt, variant]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages]);

  function learn(slug: string) {
    const story = bySlug.get(slug);
    if (!story?.categorySlug) return;

    savePrefs({
      ...prefs,
      learned: {
        ...prefs.learned,
        [story.categorySlug]: Math.min(
          10_000,
          (prefs.learned[story.categorySlug] ?? 0) + 1,
        ),
      },
    });
  }

  function navigate(href: string) {
    const slug = /^\/article\/([a-z0-9-]+)/i.exec(href)?.[1];
    if (slug) learn(slug);
    onClose?.();
  }

  async function openThread(id: string) {
    pending.current?.abort();
    pending.current = null;
    busyRef.current = false;
    setBusy(false);
    setThreadId(id);
    setView("chat");

    const controller = new AbortController();
    pending.current = controller;
    const loaded = await fetchMessages(id, controller.signal).catch(() => null);

    if (!controller.signal.aborted && loaded) setMessages(loaded);
    if (pending.current === controller) pending.current = null;
  }

  function startNew() {
    pending.current?.abort();
    pending.current = null;
    busyRef.current = false;
    setBusy(false);
    setThreadId(null);
    setMessages([]);
    setMode(null);
    setView("chat");
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  function stop() {
    pending.current?.abort();
    pending.current = null;
    busyRef.current = false;
    setBusy(false);
    setMessages((current) => {
      const last = current[current.length - 1];
      return last?.role === "assistant" && !last.content
        ? current.slice(0, -1)
        : current;
    });
  }

  async function ask(text: string, base: ChatMessage[] = messages) {
    const content = text.trim();
    if (!content || busyRef.current) return;

    busyRef.current = true;
    const next: ChatMessage[] = [
      ...base.filter((message) => !message.error),
      { role: "user", content },
    ];

    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");
    setView("chat");
    setBusy(true);

    const controller = new AbortController();
    pending.current = controller;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threadId,
          content,
          page: contextSlug,
          prefs: {
            topics: sentTopics(prefs),
            length: prefs.length,
          },
        }),
        signal: controller.signal,
      });

      const returnedThreadId = response.headers.get("X-Thread-Id");
      if (returnedThreadId) setThreadId(returnedThreadId);

      const replyMode = response.headers.get("X-Chat-Mode");
      if (replyMode === "ai" || replyMode === "library") setMode(replyMode);

      if (!response.ok || !response.body) {
        const payload = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(payload?.error ?? "Chat failed. Try again in a moment.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          answer += decoder.decode(value, { stream: true });
          setMessages([...next, { role: "assistant", content: answer }]);
        }
        answer += decoder.decode();
      } finally {
        reader.releaseLock();
      }

      if (!answer.trim()) {
        throw new Error("No reply came back. Try again in a moment.");
      }

      setMessages([...next, { role: "assistant", content: answer }]);
      await refreshThreads().catch(() => null);
    } catch (error) {
      if (controller.signal.aborted) return;

      const message = error instanceof Error
        ? error.message
        : "Try again in a moment.";
      setMessages([
        ...next,
        { role: "assistant", content: message, error: true },
      ]);
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        busyRef.current = false;
        setBusy(false);
      }
    }
  }

  function retry() {
    let lastUserIndex = -1;
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      if (messages[index]?.role === "user") {
        lastUserIndex = index;
        break;
      }
    }

    if (lastUserIndex < 0) return;
    void ask(messages[lastUserIndex]!.content, messages.slice(0, lastUserIndex));
  }

  async function copy(index: number, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(index);
      window.setTimeout(() => {
        setCopied((value) => (value === index ? null : value));
      }, 1600);
    } catch {
      setCopied(null);
    }
  }

  function onKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void ask(input);
    }
  }

  const last = messages[messages.length - 1];
  const followUps =
    !busy && last?.role === "assistant" && !last.error
      ? suggestFrom(last.content, bySlug)
      : [];
  const starters = startersFor(contextStory, prefs, catalog);
  const fieldId = variant === "page" ? "page-chat" : "site-chat";

  const header = (
    <div className="relative isolate overflow-hidden bg-neutral-950 px-4 pb-3 pt-3.5 text-white">
      <span
        aria-hidden
        className="absolute inset-0 -z-10 opacity-90"
        style={{
          backgroundImage:
            "radial-gradient(80% 140% at 100% 0%, rgba(192,107,61,0.55), transparent 60%), radial-gradient(60% 120% at 0% 100%, rgba(84,46,74,0.64), transparent 65%)",
        }}
      />
      <div className="flex items-center justify-between gap-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-linear-to-br from-[#f2a877] to-[#c06b3d] text-neutral-950 shadow-[0_0_24px_rgba(242,168,119,0.45)]">
            <AskIcon className="size-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold leading-tight">Ask Lumina</span>
            <span className="flex items-center gap-1.5 text-xs text-white/65">
              <span className="relative flex size-1.5">
                <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400" />
                <span className="relative size-1.5 rounded-full bg-emerald-400" />
              </span>
              <span className="truncate">
                {storyCount ? `Knows all ${storyCount} stories` : "Online"}
              </span>
            </span>
          </span>
        </div>

        <span className="flex shrink-0 items-center">
          <HeaderButton
            label="Tune your picks"
            active={view === "tune"}
            onClick={() => setView(view === "tune" ? "chat" : "tune")}
          >
            <SlidersHorizontal />
          </HeaderButton>
          <HeaderButton
            label="Your chats"
            active={view === "threads"}
            onClick={() => setView(view === "threads" ? "chat" : "threads")}
            className={cn(variant === "page" && "lg:hidden")}
          >
            <MessageSquare />
          </HeaderButton>
          <HeaderButton label="New chat" onClick={startNew}>
            <SquarePen />
          </HeaderButton>
          {variant === "widget" ? (
            <Link
              href={threadId ? `/chat?thread=${encodeURIComponent(threadId)}` : "/chat"}
              className="grid size-8 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"
              onClick={onClose}
              aria-label="Open full chat page"
              title="Open full chat page"
            >
              <Expand />
            </Link>
          ) : null}
        </span>
      </div>
    </div>
  );
  const empty = (
    <div className="@container min-h-0 w-full min-w-0 flex-1 overflow-y-auto overflow-x-hidden scrollbar-none">
      <div className="mx-auto w-full max-w-2xl px-4 py-5 @sm:px-5 @sm:py-7">
        <p className="text-sm font-medium text-primary">{greeting()}</p>
        <p className="mt-1 text-balance text-xl font-semibold leading-tight @sm:text-2xl">
          {contextStory
            ? "Want the short version of this story?"
            : "What are you in the mood to read?"}
        </p>
        <p className="mt-2 text-pretty text-[13px] leading-relaxed text-muted-foreground @sm:text-sm">
          {contextStory
            ? "I can summarize it, pull out the key points, or find what to read next."
            : "Ask for a topic, a quick read, a summary, or anything about how Lumina works."}
        </p>

        <div className="mt-4 grid grid-cols-1 gap-2 @lg:grid-cols-2">
          {starters.map((starter, index) => (
            <button
              key={starter.text}
              type="button"
              onClick={() => void ask(starter.text)}
              disabled={busy}
              className="group flex w-full min-w-0 items-center gap-2.5 rounded-2xl border bg-background p-2.5 text-left text-[13px] transition duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 @sm:gap-3 @sm:text-sm"
              style={{ animationDelay: `${index * 50}ms`, animationDuration: "500ms" }}
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary [&_svg]:size-4">
                {starter.icon}
              </span>
              <span className="min-w-0 flex-1 text-pretty wrap-break-word font-medium leading-snug">
                {starter.text}
              </span>
              <ArrowUp className="hidden size-4 shrink-0 rotate-45 text-muted-foreground opacity-0 transition group-hover:opacity-100 @xs:block" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const conversation = (
    <ScrollArea className="min-h-0 flex-1 ">
      <ol className="space-y-5 px-4 py-4" aria-live="polite">
        {messages.map((message, index) =>
          message.role === "user" ? (
            <li
              key={`${index}-${message.role}`}
              className="ml-10 flex justify-end motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1"
            >
              <p className="whitespace-pre-wrap rounded-2xl rounded-br-md bg-foreground px-3.5 py-2 text-sm text-background">
                {message.content}
              </p>
            </li>
          ) : (
            <li
              key={`${index}-${message.role}`}
              className="group/message flex gap-2.5 motion-safe:animate-in motion-safe:fade-in"
            >
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-linear-to-br from-[#f2a877] to-[#c06b3d] text-neutral-950">
                <AiMark className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div
                  className={cn(
                    "text-sm leading-relaxed",
                    message.error &&
                      "rounded-2xl border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-destructive",
                  )}
                >
                  {message.content ? (
                    <ChatText
                      text={message.content}
                      stories={bySlug}
                      onNavigate={navigate}
                    />
                  ) : (
                    <Thinking count={storyCount} />
                  )}
                </div>

                {message.content && !(busy && index === messages.length - 1) ? (
                  <div className="mt-1.5 flex items-center gap-1 text-muted-foreground">
                    {message.error ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 rounded-full"
                        onClick={retry}
                      >
                        <RotateCcw />
                        Try again
                      </Button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void copy(index, message.content)}
                        className="inline-flex h-7 items-center gap-1 rounded-full px-2 text-xs opacity-70 transition hover:bg-muted hover:opacity-100 focus-visible:opacity-100"
                        aria-label="Copy answer"
                      >
                        {copied === index ? (
                          <Check className="size-3.5" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                ) : null}
              </div>
            </li>
          ),
        )}
      </ol>

      {followUps.length ? (
        <div className="flex flex-wrap gap-1.5 px-4 pb-4 pl-12">
          {followUps.map((followUp, index) => (
            <button
              key={followUp}
              type="button"
              onClick={() => void ask(followUp)}
              className="rounded-full border bg-background px-3 py-1.5 text-xs font-medium transition duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1"
              style={{ animationDelay: `${index * 60}ms` }}
            >
              {followUp}
            </button>
          ))}
        </div>
      ) : null}
      <div ref={endRef} />
    </ScrollArea>
  );

  const composer = (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void ask(input);
      }}
      className="border-t bg-card p-3"
    >
      {contextStory ? (
        <div className="mb-2 flex items-center gap-2 rounded-xl bg-muted/70 py-1.5 pl-2.5 pr-1.5 text-xs">
          <BookOpen className="size-3.5 shrink-0 text-primary" />
          <span className="min-w-0 flex-1 truncate">
            <span className="text-muted-foreground">Reading </span>
            <span className="font-medium">{contextStory.title}</span>
          </span>
          <button
            type="button"
            onClick={() => setDetached(pageSlug ?? null)}
            className="grid size-6 place-items-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
            aria-label="Stop using this story as context"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : null}

      <label className="sr-only" htmlFor={fieldId}>Message</label>
      <div className="flex items-end gap-2 rounded-3xl border bg-background py-1.5 pl-4 pr-1.5 transition focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25">
        <textarea
          ref={inputRef}
          id={fieldId}
          rows={1}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={onKey}
          maxLength={1000}
          autoComplete="off"
          placeholder={contextStory ? "Ask about this story…" : "Ask about a story or topic…"}
          className="max-h-32 min-h-9 flex-1 resize-none bg-transparent py-2 text-base outline-none placeholder:text-muted-foreground sm:text-sm scrollbar-none"
        />

        {busy ? (
          <Button
            type="button"
            size="icon"
            variant="secondary"
            onClick={stop}
            aria-label="Stop answering"
            className="size-9 shrink-0 rounded-full"
          >
            <Square className="fill-current" />
          </Button>
        ) : (
          <Button
            type="submit"
            size="icon"
            isDisabled={!input.trim()}
            aria-label="Send message"
            className="size-9 shrink-0 rounded-full transition duration-300 enabled:hover:scale-105"
          >
            <ArrowUp />
          </Button>
        )}
      </div>

      <p className="mt-2 flex items-center justify-between gap-2 px-1 text-[11px] text-muted-foreground">
        <span>
          {answeredBy === "ai"
            ? "AI answers can be wrong. Check the story."
            : "Answers come straight from the Lumina archive."}
        </span>
        <span className="hidden sm:inline">Shift + Enter for a new line</span>
      </p>
    </form>
  );

  const threadList = (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between px-4 pb-2 pt-4">
        <p className="text-sm font-semibold">Your chats</p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-primary"
          onClick={startNew}
        >
          <SquarePen />
          New chat
        </Button>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <ul className="space-y-1 px-2 pb-3">
          {threads.length === 0 ? (
            <li className="px-2 py-1 text-sm text-muted-foreground">
              No saved chats yet.
            </li>
          ) : null}

          {threads.map((thread) => (
            <li key={thread.id}>
              <button
                type="button"
                onClick={() => void openThread(thread.id)}
                aria-current={thread.id === threadId ? "true" : undefined}
                className={cn(
                  "w-full rounded-xl px-3 py-2 text-left text-sm transition-colors",
                  thread.id === threadId
                    ? "bg-primary/10 text-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <span className="block line-clamp-1">{thread.title}</span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {formatDistanceToNowStrict(new Date(thread.updatedAt), {
                    addSuffix: true,
                  })}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </ScrollArea>
    </div>
  );

  const learned = Object.entries(prefs.learned)
    .map(([slug, count]) => ({
      slug,
      count,
      name: catalog?.sections.find((section) => section.slug === slug)?.name,
    }))
    .filter(
      (item): item is { slug: string; count: number; name: string } =>
        Boolean(item.name),
    )
    .sort((a, b) => b.count - a.count);
  const maxLearned = Math.max(1, ...learned.map((item) => item.count));

  const tune = (
    <ScrollArea className="min-h-8 flex-1 ">
      <div className="space-y-6 px-6 py-5">
        <div>
          <p className="text-base font-semibold tracking-tight">Tune your picks</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Lumina uses these preferences to rank recommendations. They stay on this device unless you're signed in.
          </p>
        </div>

        <fieldset>
          <legend className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Topics you like
          </legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {(catalog?.sections ?? []).map((section) => {
              const selected = prefs.topics.includes(section.slug);
              return (
                <button
                  key={section.slug}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    savePrefs({
                      ...prefs,
                      topics: selected
                        ? prefs.topics.filter((topic) => topic !== section.slug)
                        : [...prefs.topics, section.slug],
                    })
                  }
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-background hover:border-foreground/30",
                  )}
                >
                  {selected ? <Check className="size-3.5" /> : null}
                  {section.name}
                  <span className={cn(
                    "text-xs",
                    selected ? "text-primary-foreground/70" : "text-muted-foreground",
                  )}>
                    {section.count}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Reading length
          </legend>
          <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1">
            {([
              ["quick", "Quick", "≤ 5 min"],
              ["any", "Any", "A mix"],
              ["deep", "Deep", "6+ min"],
            ] as const).map(([value, label, hint]) => (
              <button
                key={value}
                type="button"
                aria-pressed={prefs.length === value}
                onClick={() => savePrefs({ ...prefs, length: value })}
                className={cn(
                  "rounded-xl px-2 py-2 text-sm transition",
                  prefs.length === value
                    ? "bg-background font-semibold shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
                <span className="block text-[11px] font-normal text-muted-foreground">
                  {hint}
                </span>
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Learned from your clicks
          </p>

          {learned.length ? (
            <div className="mt-2.5 space-y-2">
              {learned.map((item) => (
                <div key={item.slug} className="flex items-center gap-3 text-sm">
                  <span className="min-w-0 shrink-0 truncate">{item.name}</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <span
                      className="block h-full rounded-full bg-primary transition-[width] duration-700"
                      style={{ width: `${(item.count / maxLearned) * 100}%` }}
                    />
                  </span>
                  <span className="w-6 text-right text-xs tabular-nums text-muted-foreground">
                    {item.count}
                  </span>
                </div>
              ))}

              <button
                type="button"
                onClick={() => savePrefs({ ...prefs, learned: {} })}
                className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Forget what you learned
              </button>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              Open stories from the chat and Lumina will learn which sections you come back to.
            </p>
          )}
        </div>

        <p className="rounded-2xl bg-muted/60 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
          {answeredBy === "ai"
            ? "AI answers are generated with Claude and grounded in the Lumina archive and the story you're reading."
            : "Answers come from Lumina's built-in librarian, which searches the archive, key points, and site guide."}
        </p>

        <Button
          type="button"
          className="w-full rounded-full"
          onClick={() => setView("chat")}
        >
          Done
        </Button>
      </div>
    </ScrollArea>
  );

  const body =
    view === "tune"
      ? tune
      : view === "threads"
        ? threadList
        : messages.length
          ? conversation
          : empty;

  if (variant === "page") {
    return (
      <div className="grid h-[min(48rem,calc(100svh-9rem))] min-h-120 overflow-hidden rounded-[1.75rem] border bg-card shadow-[0_24px_70px_-32px_rgba(12,12,14,0.35)] lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="hidden min-h-0 flex-col border-r bg-muted/10 lg:flex">
          {threadList}
        </aside>
        <div className="flex min-h-0 flex-col">
          {header}
          <div className="flex min-h-0 flex-1 flex-col">
            {view === "threads" ? (
              <div className="flex min-h-0 flex-1 flex-col lg:hidden">
                {threadList}
              </div>
            ) : (
              body
            )}
          </div>
          {view === "chat" ? composer : null}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {header}
      {body}
      {view === "chat" ? composer : null}
    </div>
  );
}

function HeaderButton({
  label,
  onClick,
  active,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "grid size-8 place-items-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 [&_svg]:size-4",
        active && "bg-white/15 text-white",
        className,
      )}
    >
      {children}
    </button>
  );
}

function startersFor(
  story: CatalogStory | undefined,
  prefs: Prefs,
  catalog: Catalog | null,
): Starter[] {
  if (story) {
    return [
      { text: "Summarize this story", icon: <Sparkles /> },
      { text: "What are the key points?", icon: <BookOpen /> },
      { text: "What should I read next?", icon: <Compass /> },
      { text: "What's popular right now?", icon: <Flame /> },
    ];
  }

  const liked = (catalog?.sections ?? []).filter((section) =>
    prefs.topics.includes(section.slug),
  );

  return [
    {
      text: liked.length ? `What's new in ${liked[0]!.name}?` : "Where should I start?",
      icon: <Compass />,
    },
    { text: "What's popular right now?", icon: <Flame /> },
    { text: "Something I can read in 5 minutes?", icon: <Flame /> },
    { text: "What is Lumina?", icon: <HelpCircle /> },
    { text: "How do I write for Lumina?", icon: <PenLine /> },
  ];
}

function suggestFrom(
  text: string,
  stories: Map<string, CatalogStory>,
) {
  const linked = [...text.matchAll(/\/article\/([a-z0-9-]+)/g)]
    .map((match) => stories.get(match[1]!))
    .filter((story): story is CatalogStory => Boolean(story));

  if (!linked.length) {
    return ["Where should I start?", "What's popular right now?"];
  }

  const first = linked[0]!;
  const ideas = [
    linked.length > 1
      ? `Summarize "${short(first.title)}"`
      : "What should I read next?",
    `More on ${first.categoryName}`,
  ];

  ideas.push(
    linked.some((story) => story.minutes > 5)
      ? "Something shorter"
      : "Show me more",
  );

  return ideas;
}

const TOKEN = /\[([^\]]+)\]\((\/[^)\s]*)\)|\*\*([^*]+)\*\*/g;
const STORY_LINE = /^\[([^\]]+)\]\(\/article\/([a-z0-9-]+)\)(?:\s+-.*)?$/i;

function ChatText({
  text,
  stories,
  onNavigate,
}: {
  text: string;
  stories: Map<string, CatalogStory>;
  onNavigate: (href: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      {text.split("\n").map((line, lineIndex) => {
        if (!line.trim()) return <div key={lineIndex} className="h-1" />;

        const bullet = /^\s*[-*]\s+/.test(line);
        const body = line.replace(/^\s*[-*]\s+/, "").trim();
        const card = bullet ? STORY_LINE.exec(body) : null;
        const story = card ? stories.get(card[2]!) : undefined;

        if (card && story) {
          return (
            <StoryRow
              key={lineIndex}
              story={story}
              onNavigate={onNavigate}
            />
          );
        }

        const parts: ReactNode[] = [];
        let lastIndex = 0;
        TOKEN.lastIndex = 0;

        for (const match of body.matchAll(TOKEN)) {
          const index = match.index ?? 0;
          if (index > lastIndex) {
            parts.push(body.slice(lastIndex, index));
          }

          const [, label, href, bold] = match;

          if (bold) {
            parts.push(
              <strong key={`${lineIndex}-${index}`} className="font-semibold">
                {bold}
              </strong>,
            );
          } else if (label && href) {
            parts.push(
              <Link
                key={`${lineIndex}-${index}`}
                href={href}
                onClick={() => onNavigate(href)}
                className="font-medium text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:decoration-primary"
              >
                {label}
              </Link>,
            );
          }

          lastIndex = index + match[0].length;
        }

        if (lastIndex < body.length) {
          parts.push(body.slice(lastIndex));
        }

        return bullet ? (
          <p key={lineIndex} className="flex gap-2">
            <span
              aria-hidden
              className="mt-2 size-1 shrink-0 rounded-full bg-primary"
            />
            <span>{parts}</span>
          </p>
        ) : (
          <p key={lineIndex}>{parts}</p>
        );
      })}
    </div>
  );
}

function StoryRow({
  story,
  onNavigate,
}: {
  story: CatalogStory;
  onNavigate: (href: string) => void;
}) {
  const href = `/article/${story.slug}`;

  return (
    <Link
      href={href}
      onClick={() => onNavigate(href)}
      className="group/story flex items-center gap-3 rounded-2xl border bg-background p-2 pr-3 transition duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_30px_-18px_rgba(30,20,10,0.45)] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1"
    >
      <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-muted">
        <Image
          src={story.coverImage}
          alt=""
          fill
          sizes="48px"
          className="object-cover transition duration-700 group-hover/story:scale-110"
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[13px] font-semibold leading-snug text-foreground">
          {story.title}
        </span>
        <span className="mt-0.5 block text-xs text-muted-foreground">
          {story.categoryName} · {story.minutes} min · {story.authorName}
        </span>
      </span>
      <ArrowUp className="size-4 shrink-0 rotate-45 text-muted-foreground transition duration-300 group-hover/story:-translate-y-0.5 group-hover/story:translate-x-0.5 group-hover/story:text-primary" />
    </Link>
  );
}

function Thinking({ count }: { count: number }) {
  return (
    <span
      className="flex h-5 items-center gap-2 text-sm text-muted-foreground"
      aria-label="Lumina is thinking"
    >
      <span className="flex gap-1">
        {[0, 160, 320].map((delay) => (
          <span
            key={delay}
            className="size-1.5 rounded-full bg-primary/70 motion-safe:animate-bounce"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </span>
      <span className="motion-safe:animate-pulse">
        {count ? `Looking through ${count} stories…` : "Thinking…"}
      </span>
    </span>
  );
}

export function AskIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 3C7.03 3 3 6.36 3 10.5c0 2.1 1.13 3.99 2.95 5.2L5.5 19l3.5-1.8c.96.2 1.97.3 3 .3 4.97 0 9-3.36 9-7.5S16.97 3 12 3Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M12 6.9c.33 1.95 1.08 2.83 3 3.2-1.92.37-2.67 1.25-3 3.2-.33-1.95-1.08-2.83-3-3.2 1.92-.37 2.67-1.25 3-3.2Z"
        fill="currentColor"
      />
      <circle cx="17.6" cy="5.4" r="1.15" fill="currentColor" />
    </svg>
  );
}

export function AiMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M15 2.5c.5 4.2 2.3 6.8 6.5 8.5-4.2 1.7-6 4.3-6.5 8.5-.5-4.2-2.3-6.8-6.5-8.5 4.2-1.7 6-4.3 6.5-8.5Z"
      />
      <path
        fill="currentColor"
        d="M25 16.5c.3 2.2 1.2 3.5 3.4 4.4-2.2.9-3.1 2.2-3.4 4.4-.3-2.2-1.2-3.5-3.4-4.4 2.2-.9 3.1-2.2 3.4-4.4Z"
      />
      <circle cx="8.5" cy="23.5" r="2.1" fill="currentColor" />
    </svg>
  );
}
