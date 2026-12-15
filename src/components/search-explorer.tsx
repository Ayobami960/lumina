
"use client";

import { format, isValid, parseISO } from "date-fns";
import {
  ArrowRight,
  ArrowUpRight,
  Clock3,
  CornerDownLeft,
  History,
  LoaderCircle,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import { cn } from "cn";
import {
  didYouMean,
  normalize,
  searchStories,
  splitByStrength,
  vocabulary,
  type SearchHit,
} from "@/lib/search";

export type SearchStory = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  coverImage: string;
  publishedAt: string | null;
  viewCount: number;
  authorName: string;
  authorSlug: string | null;
  categoryName: string;
  categorySlug: string;
  tags: { name: string }[];
  keyPoints: string[];
  minutes: number;
};

type Sort = "relevance" | "newest" | "popular";
type Length = "any" | "quick" | "deep";

type SearchTiers = {
  top: SearchHit<SearchStory>[];
  related: SearchHit<SearchStory>[];
};

const RECENT_KEY = "lumina:recent-searches";
const RECENT_EVENT = "lumina:recent-searches-changed";
const MAX_RECENT_SEARCHES = 6;

/* -------------------------------------------------------------------------- */
/* Recent searches                                                            */
/* -------------------------------------------------------------------------- */

function subscribeRecent(listener: () => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  window.addEventListener("storage", listener);
  window.addEventListener(RECENT_EVENT, listener);

  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(RECENT_EVENT, listener);
  };
}

function getRecentSnapshot(): string {
  try {
    return window.localStorage.getItem(RECENT_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function getServerRecentSnapshot(): string {
  return "[]";
}

function parseRecentSearches(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (item): item is string =>
        typeof item === "string" && item.trim().length > 0,
    );
  } catch {
    return [];
  }
}

function writeRecentSearches(searches: string[]) {
  const unique = new Map<string, string>();

  for (const search of searches) {
    const value = search.trim();
    const key = normalize(value);

    if (value && key && !unique.has(key)) {
      unique.set(key, value);
    }
  }

  const next = [...unique.values()].slice(0, MAX_RECENT_SEARCHES);

  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Search remains functional when browser storage is unavailable.
  }

  window.dispatchEvent(new Event(RECENT_EVENT));
}

/* -------------------------------------------------------------------------- */
/* Search utilities                                                           */
/* -------------------------------------------------------------------------- */

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function Highlight({
  text,
  terms,
}: {
  text: string;
  terms: string[];
}) {
  const usableTerms = [
    ...new Set(
      terms
        .map((term) => term.trim())
        .filter((term) => term.length > 1),
    ),
  ];

  if (!usableTerms.length || !text) {
    return text;
  }

  const pattern = new RegExp(
    `(${usableTerms
      .map(escapeRegExp)
      .sort((a, b) => b.length - a.length)
      .join("|")})`,
    "gi",
  );

  return text.split(pattern).map((part, index) =>
    index % 2 === 1 ? (
      <mark
        key={`${part}-${index}`}
        className="rounded-sm bg-primary/15 px-0.5 text-inherit"
      >
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

function isValidDate(
  value: string | null | undefined,
): value is string {
  if (!value) {
    return false;
  }

  const date = parseISO(value);

  return isValid(date);
}

/* -------------------------------------------------------------------------- */
/* Main search explorer                                                       */
/* -------------------------------------------------------------------------- */

export function SearchExplorer({
  stories,
  initialQuery,
  initialSection,
  initialSort,
  initialLength,
}: {
  stories: SearchStory[];
  initialQuery: string;
  initialSection: string;
  initialSort: Sort | null;
  initialLength: Length;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState(initialQuery);
  const [section, setSection] = useState(initialSection);
  const [sort, setSort] = useState<Sort | null>(initialSort);
  const [length, setLength] = useState<Length>(initialLength);

  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [focused, setFocused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);

  const recentRaw = useSyncExternalStore(
    subscribeRecent,
    getRecentSnapshot,
    getServerRecentSnapshot,
  );

  const recentSearches = useMemo(
    () => parseRecentSearches(recentRaw),
    [recentRaw],
  );

  const typedQuery = debouncedQuery.trim();
  const liveQuery = query.trim();

  const isPending = liveQuery !== typedQuery;

  const activeSort: Sort =
    sort ?? (typedQuery ? "relevance" : "newest");

  /* ------------------------------------------------------------------------ */
  /* Suggestions                                                              */
  /* ------------------------------------------------------------------------ */

  const suggestions = useMemo(
    () =>
      liveQuery.length >= 2
        ? searchStories(liveQuery, stories, 1.5).slice(0, 5)
        : [],
    [liveQuery, stories],
  );

  const showSuggestions =
    focused && menuOpen && suggestions.length > 0;

  /* ------------------------------------------------------------------------ */
  /* Search results                                                           */
  /* ------------------------------------------------------------------------ */

  const hits = useMemo<SearchHit<SearchStory>[]>(
    () =>
      typedQuery
        ? searchStories(typedQuery, stories, 1)
        : stories.map((story) => ({
            story,
            score: 0,
            terms: [],
            coverage: 0,
          })),
    [typedQuery, stories],
  );

  const lengthFilteredHits = useMemo(
    () =>
      hits.filter(({ story }) => {
        if (length === "quick") {
          return story.minutes <= 5;
        }

        if (length === "deep") {
          return story.minutes >= 6;
        }

        return true;
      }),
    [hits, length],
  );

  /* ------------------------------------------------------------------------ */
  /* Categories                                                               */
  /* ------------------------------------------------------------------------ */

  const sections = useMemo(() => {
    const categories = new Map<string, string>();

    for (const story of stories) {
      if (story.categorySlug && story.categoryName) {
        categories.set(story.categorySlug, story.categoryName);
      }
    }

    return [...categories.entries()].map(([slug, name]) => ({
      slug,
      name,
      count: lengthFilteredHits.filter(
        ({ story }) => story.categorySlug === slug,
      ).length,
    }));
  }, [stories, lengthFilteredHits]);

  /* ------------------------------------------------------------------------ */
  /* Filtering and sorting                                                    */
  /* ------------------------------------------------------------------------ */

  const results = useMemo(() => {
    const filtered = lengthFilteredHits.filter(
      ({ story }) =>
        !section || story.categorySlug === section,
    );

    return [...filtered].sort((a, b) => {
      if (activeSort === "popular") {
        return (
          (b.story.viewCount ?? 0) -
          (a.story.viewCount ?? 0)
        );
      }

      if (activeSort === "newest" || !typedQuery) {
        const dateA = a.story.publishedAt
          ? new Date(a.story.publishedAt).getTime()
          : 0;

        const dateB = b.story.publishedAt
          ? new Date(b.story.publishedAt).getTime()
          : 0;

        return dateB - dateA;
      }

      return b.score - a.score;
    });
  }, [lengthFilteredHits, section, activeSort, typedQuery]);

  /* ------------------------------------------------------------------------ */
  /* Search result tiers                                                       */
  /* ------------------------------------------------------------------------ */

  const tiers = useMemo<SearchTiers>(
    () =>
      typedQuery && activeSort === "relevance"
        ? splitByStrength(results)
        : {
            top: results,
            related: [],
          },
    [typedQuery, activeSort, results],
  );

  const visibleCount =
    tiers.top.length + tiers.related.length;

  /* ------------------------------------------------------------------------ */
  /* Spelling suggestions                                                      */
  /* ------------------------------------------------------------------------ */

  const suggestion = useMemo(
    () =>
      typedQuery && visibleCount === 0
        ? didYouMean(typedQuery, vocabulary(stories))
        : null,
    [typedQuery, visibleCount, stories],
  );

  const popularTerms = useMemo(
    () => topTerms(stories),
    [stories],
  );

  const hasFilters =
    Boolean(section) || length !== "any";

  /* ------------------------------------------------------------------------ */
  /* Debounce search input                                                     */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedQuery(query),
      query.trim() ? 300 : 0,
    );

    return () => window.clearTimeout(timer);
  }, [query]);

  /* ------------------------------------------------------------------------ */
  /* Synchronize URL                                                           */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams();

      if (typedQuery) {
        params.set("q", typedQuery);
      }

      if (section) {
        params.set("category", section);
      }

      if (sort) {
        params.set("sort", sort);
      }

      if (length !== "any") {
        params.set("length", length);
      }

      const search = params.toString();
      const nextUrl = search ? `/search?${search}` : "/search";

      const currentUrl =
        `${window.location.pathname}${window.location.search}`;

      if (nextUrl !== currentUrl) {
        window.history.replaceState(
          window.history.state,
          "",
          nextUrl,
        );
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [typedQuery, section, sort, length]);

  /* ------------------------------------------------------------------------ */
  /* Global keyboard shortcut                                                  */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    function handleGlobalShortcut(
      event: globalThis.KeyboardEvent,
    ) {
      const target = event.target as HTMLElement | null;

      const isTypingTarget =
        target?.isContentEditable ||
        (target &&
          ["INPUT", "TEXTAREA", "SELECT"].includes(
            target.tagName,
          ));

      if (
        event.key === "/" &&
        !isTypingTarget &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey
      ) {
        event.preventDefault();

        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }

    window.addEventListener("keydown", handleGlobalShortcut);

    return () =>
      window.removeEventListener(
        "keydown",
        handleGlobalShortcut,
      );
  }, []);

  useEffect(() => {
    setActiveSuggestion(-1);
  }, [liveQuery]);

  /* ------------------------------------------------------------------------ */
  /* Search actions                                                            */
  /* ------------------------------------------------------------------------ */

  const rememberSearch = useCallback(
    (value: string) => {
      const term = value.trim();

      if (term.length < 2) {
        return;
      }

      writeRecentSearches([
        term,
        ...recentSearches.filter(
          (item) => normalize(item) !== normalize(term),
        ),
      ]);
    },
    [recentSearches],
  );

  const openStory = useCallback(
    (slug: string, searchTerm = liveQuery) => {
      rememberSearch(searchTerm);
      setMenuOpen(false);

      router.push(
        `/article/${encodeURIComponent(slug)}`,
      );
    },
    [liveQuery, rememberSearch, router],
  );

  const runSearch = useCallback(
    (value: string) => {
      setQuery(value);
      setDebouncedQuery(value);
      setMenuOpen(false);
      setActiveSuggestion(-1);

      rememberSearch(value);

      inputRef.current?.focus();
    },
    [rememberSearch],
  );

  const resetFilters = useCallback(() => {
    setSection("");
    setLength("any");
    setSort(null);
  }, []);

  /* ------------------------------------------------------------------------ */
  /* Form submission                                                           */
  /* ------------------------------------------------------------------------ */

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      showSuggestions &&
      activeSuggestion >= 0 &&
      suggestions[activeSuggestion]
    ) {
      openStory(
        suggestions[activeSuggestion].story.slug,
        liveQuery,
      );

      return;
    }

    setDebouncedQuery(query);
    setMenuOpen(false);

    rememberSearch(query);

    inputRef.current?.blur();
  }

  /* ------------------------------------------------------------------------ */
  /* Keyboard navigation                                                       */
  /* ------------------------------------------------------------------------ */

  function handleInputKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
  ) {
    if (
      event.key === "ArrowDown" ||
      event.key === "ArrowUp"
    ) {
      if (!suggestions.length) {
        return;
      }

      event.preventDefault();
      setMenuOpen(true);

      const direction =
        event.key === "ArrowDown" ? 1 : -1;

      setActiveSuggestion((current) => {
        if (current === -1) {
          return direction === 1
            ? 0
            : suggestions.length - 1;
        }

        return (
          (current + direction + suggestions.length) %
          suggestions.length
        );
      });

      return;
    }

    if (
      event.key === "Enter" &&
      showSuggestions &&
      activeSuggestion >= 0 &&
      suggestions[activeSuggestion]
    ) {
      event.preventDefault();

      openStory(
        suggestions[activeSuggestion].story.slug,
        liveQuery,
      );

      return;
    }

    if (event.key === "Escape") {
      if (showSuggestions) {
        event.preventDefault();
        setMenuOpen(false);
      } else if (query) {
        setQuery("");
        setDebouncedQuery("");
      }
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Render                                                                    */
  /* ------------------------------------------------------------------------ */

  return (
    <div className="min-w-0">
      <form
        action="/search"
        role="search"
        onSubmit={handleSubmit}
        className="group/search relative mt-7"
      >
        <label
          className="sr-only"
          htmlFor="search-q"
        >
          Search stories
        </label>

        {isPending ? (
          <LoaderCircle
            aria-hidden="true"
            className="pointer-events-none absolute left-5 top-1/2 size-5 -translate-y-1/2 animate-spin text-primary"
          />
        ) : (
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within/search:text-primary"
          />
        )}

        <input
          ref={inputRef}
          id="search-q"
          name="q"
          type="search"
          value={query}
          role="combobox"
          aria-expanded={showSuggestions}
          aria-controls="search-suggestions"
          aria-autocomplete="list"
          aria-activedescendant={
            showSuggestions && activeSuggestion >= 0
              ? `search-suggestion-${activeSuggestion}`
              : undefined
          }
          onChange={(event) => {
            setQuery(event.target.value);
            setMenuOpen(true);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            window.setTimeout(
              () => setFocused(false),
              100,
            );
          }}
          onKeyDown={handleInputKeyDown}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          placeholder="Enter stories, writers, topics."
          className="h-14 w-full rounded-full border bg-card pl-14 pr-24 text-base shadow-[0_18px_50px_-30px_rgba(30,20,10,0.35)] outline-none transition placeholder:text-muted-foreground focus:border-primary/50 focus:ring-4 focus:ring-primary/15 [&::-webkit-search-cancel-button]:hidden sm:text-lg"
        />

        <span className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-2">
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setDebouncedQuery("");
                setMenuOpen(false);
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          ) : (
            <kbd className="hidden h-7 items-center rounded-md border bg-muted px-2 font-mono text-xs text-muted-foreground sm:inline-flex">
              /
            </kbd>
          )}

          <button
            type="submit"
            aria-label="Search"
            className="grid size-10 place-items-center rounded-full bg-foreground text-background transition duration-300 hover:scale-105"
          >
            <CornerDownLeft className="size-4" />
          </button>
        </span>

        {showSuggestions && (
          <div
            id="search-suggestions"
            role="listbox"
            aria-label="Suggested stories"
            className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-3xl border bg-card p-2 shadow-[0_30px_70px_30px_rgba(20,12,6,0.25)] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1 motion-safe:duration-200"
          >
            <p className="px-3 pb-2 pt-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Suggested stories
            </p>

            {suggestions.map((hit, index) => (
              <button
                key={hit.story.id}
                id={`search-suggestion-${index}`}
                type="button"
                role="option"
                aria-selected={index === activeSuggestion}
                onMouseEnter={() =>
                  setActiveSuggestion(index)
                }
                onClick={() =>
                  openStory(hit.story.slug, liveQuery)
                }
                className={cn(
                  "flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left transition-colors",
                  index === activeSuggestion
                    ? "bg-muted"
                    : "hover:bg-muted/60",
                )}
              >
                <span className="relative size-11 shrink-0 overflow-hidden rounded-xl bg-muted">
                  {hit.story.coverImage ? (
                    <Image
                      src={hit.story.coverImage}
                      alt=""
                      fill
                      sizes="44px"
                      className="object-cover"
                    />
                  ) : null}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="line-clamp-1 text-sm font-medium">
                    <Highlight
                      text={hit.story.title}
                      terms={hit.terms}
                    />
                  </span>

                  <span className="block truncate text-xs text-muted-foreground">
                    {hit.story.categoryName} ·{" "}
                    {hit.story.minutes} min ·{" "}
                    {hit.story.authorName}
                  </span>
                </span>

                <ArrowUpRight
                  aria-hidden="true"
                  className={cn(
                    "size-4 shrink-0 transition",
                    index === activeSuggestion
                      ? "text-primary"
                      : "text-muted-foreground/50",
                  )}
                />
              </button>
            ))}

            <p className="flex items-center justify-between gap-2 border-t px-3 pb-1 pt-2.5 text-xs text-muted-foreground">
              <span>
                <kbd className="rounded border bg-muted px-1 font-mono">
                  ↑
                </kbd>{" "}
                <kbd className="rounded border bg-muted px-1 font-mono">
                  ↓
                </kbd>{" "}
                to choose,{" "}
                <kbd className="rounded border bg-muted px-1 font-mono">
                  Enter
                </kbd>{" "}
                to open
              </span>

              <span className="hidden sm:inline">
                Esc to close
              </span>
            </p>
          </div>
        )}
      </form>

      {!typedQuery && (
        <div className="mt-5 flex flex-col gap-3 text-sm">
          {recentSearches.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <History className="size-4" />
                Recent
              </span>

              {recentSearches.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => runSearch(term)}
                  className="rounded-full border bg-card px-3 py-1 transition hover:border-foreground/30"
                >
                  {term}
                </button>
              ))}

              <button
                type="button"
                onClick={() => writeRecentSearches([])}
                className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Clear
              </button>
            </div>
          )}
        </div>
      )}

      {/* Filters and sorting */}
      <div className="sticky top-20 z-20 -mx-4 border-y bg-background/85 px-4 py-3 backdrop-blur-xl sm:mx-0 sm:rounded-2xl sm:border">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
            <Chip
              active={!section}
              onClick={() => setSection("")}
            >
              All <Count>{lengthFilteredHits.length}</Count>
            </Chip>

            {sections.map((item) => (
              <Chip
                key={item.slug}
                active={section === item.slug}
                disabled={
                  item.count === 0 &&
                  section !== item.slug
                }
                onClick={() =>
                  setSection(
                    section === item.slug ? "" : item.slug,
                  )
                }
              >
                {item.name} <Count>{item.count}</Count>
              </Chip>
            ))}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
            <Segmented
              label="Length"
              value={length}
              onChange={(value) =>
                setLength(value as Length)
              }
              options={[
                ["any", "Any length"],
                ["quick", "≤ 5 min"],
                ["deep", "6+ min"],
              ]}
            />

            <Segmented
              label="Sort"
              value={activeSort}
              onChange={(value) =>
                setSort(value as Sort)
              }
              options={[
                ...(typedQuery
                  ? ([["relevance", "Best match"]] as const)
                  : []),
                ["newest", "Newest"],
                ["popular", "Most read"],
              ]}
            />
          </div>
        </div>
      </div>

      {/* Result count */}
      <p
        className="mt-6 text-sm text-muted-foreground"
        aria-live="polite"
      >
        {typedQuery ? (
          <>
            <span className="font-semibold text-foreground">
              {visibleCount}
            </span>{" "}
            {visibleCount === 1
              ? "story matches"
              : "stories match"}{" "}
            “{typedQuery}”
            {tiers.related.length > 0
              ? `, plus ${tiers.related.length} related`
              : ""}
          </>
        ) : (
          <>
            <span className="font-semibold text-foreground">
              {results.length}
            </span>{" "}
            {results.length === 1 ? "story" : "stories"}
            {hasFilters
              ? " with these filters"
              : " in the archive"}
          </>
        )}

        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="ml-2 font-medium text-foreground underline-offset-4 hover:underline"
          >
            Reset filters
          </button>
        )}
      </p>

      {/* Results */}
      <div
        className={cn(
          "transition-opacity duration-300",
          isPending && "opacity-50",
        )}
        aria-busy={isPending}
      >
        {results.length > 0 ? (
          typedQuery ? (
            <>
              <ol className="mt-5 space-y-4">
                {tiers.top.map((hit, index) => (
                  <li
                    key={hit.story.id}
                    className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:fill-mode-both"
                    style={{
                      animationDelay: `${Math.min(index, 6) * 45}ms`,
                      animationDuration: "450ms",
                    }}
                  >
                    <ResultRow
                      story={hit.story}
                      terms={hit.terms}
                      lead={
                        index === 0 &&
                        activeSort === "relevance"
                      }
                      onOpen={() =>
                        rememberSearch(typedQuery)
                      }
                    />
                  </li>
                ))}
              </ol>

              {tiers.related.length > 0 && (
                <section
                  className="mt-10"
                  aria-labelledby="related-heading"
                >
                  <h2
                    id="related-heading"
                    className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground"
                  >
                    Related stories
                  </h2>

                  <p className="mt-1 text-sm text-muted-foreground">
                    These share a word or topic with your search.
                  </p>

                  <ol className="mt-4 grid gap-3 md:grid-cols-2">
                    {tiers.related.map((hit) => (
                      <li key={hit.story.id}>
                        <ResultRow
                          story={hit.story}
                          terms={hit.terms}
                          lead={false}
                          onOpen={() =>
                            rememberSearch(typedQuery)
                          }
                        />
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </>
          ) : (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((hit, index) => (
                <div
                  key={hit.story.id}
                  className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:fill-mode-both"
                  style={{
                    animationDelay: `${Math.min(index, 8) * 45}ms`,
                    animationDuration: "450ms",
                  }}
                >
                  <GridCard
                    story={hit.story}
                    eager={index < 3}
                  />
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="mt-8 rounded-[1.75rem] border border-dashed bg-card/60 px-6 py-12 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
              <Search className="size-6" />
            </span>

            <p className="mt-5 text-xl font-semibold tracking-tight">
              {typedQuery
                ? `Nothing matches “${typedQuery}”`
                : "No stories with these filters"}
            </p>

            {suggestion ? (
              <p className="mt-2 text-muted-foreground">
                Did you mean{" "}
                <button
                  type="button"
                  onClick={() => runSearch(suggestion)}
                  className="font-semibold text-primary underline-offset-4 hover:underline"
                >
                  {suggestion}
                </button>
                ?
              </p>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                Try a broader word or another section.
              </p>
            )}

            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-full border bg-background px-4 py-2 text-sm font-medium transition hover:border-foreground/30"
                >
                  Reset filters
                </button>
              )}

              {typedQuery && (
                <Link
                  href={`/chat?ask=${encodeURIComponent(
                    `Do you have anything about ${typedQuery}?`,
                  )}`}
                  className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition hover:opacity-90"
                >
                  <Sparkles className="size-4" />
                  Ask Lumina instead
                </Link>
              )}
            </div>

            {popularTerms.length > 0 && (
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {popularTerms.slice(0, 5).map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => runSearch(term)}
                    className="rounded-full bg-muted px-3 py-1 text-sm transition hover:bg-primary/10 hover:text-primary"
                  >
                    {term}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Popular search terms                                                       */
/* -------------------------------------------------------------------------- */

function topTerms(stories: SearchStory[]): string[] {
  const counts = new Map<string, number>();

  for (const story of stories) {
    const weight = Math.max(1, story.viewCount || 1);

    for (const tag of story.tags ?? []) {
      const name = tag.name?.trim();

      if (!name) {
        continue;
      }

      counts.set(
        name,
        (counts.get(name) ?? 0) + weight,
      );
    }
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)
    .map(([name]) => name);
}

/* -------------------------------------------------------------------------- */
/* Filter chip                                                                */
/* -------------------------------------------------------------------------- */

function Chip({
  active,
  disabled = false,
  onClick,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition duration-300 disabled:cursor-not-allowed disabled:opacity-40",
        active
          ? "border-foreground bg-foreground text-background"
          : "bg-card hover:border-foreground/30",
      )}
    >
      {children}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* Result count                                                               */
/* -------------------------------------------------------------------------- */

function Count({ children }: { children: ReactNode }) {
  return (
    <span className="text-xs font-normal tabular-nums opacity-60">
      {children}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Segmented controls                                                         */
/* -------------------------------------------------------------------------- */

function Segmented({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly (readonly [string, string])[];
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex shrink-0 rounded-full bg-muted p-1"
    >
      {options.map(([key, optionLabel]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={cn(
            "h-7 rounded-full px-3 text-xs font-medium whitespace-nowrap transition duration-300",
            value === key
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {optionLabel}
        </button>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Story metadata                                                             */
/* -------------------------------------------------------------------------- */

function Meta({ story }: { story: SearchStory }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
      <span className="font-semibold uppercase tracking-[0.12em] text-primary">
        {story.categoryName}
      </span>

      <span aria-hidden="true">·</span>

      <span>{story.authorName}</span>

      <span aria-hidden="true">·</span>

      <span className="inline-flex items-center gap-1">
        <Clock3
          aria-hidden="true"
          className="size-3"
        />
        {story.minutes} min read
      </span>

      {isValidDate(story.publishedAt) && (
        <>
          <span aria-hidden="true">·</span>

          <time dateTime={story.publishedAt}>
            {format(
              parseISO(story.publishedAt),
              "d MMM yyyy",
            )}
          </time>
        </>
      )}
    </span>
  );
}

function ResultRow({
  story,
  terms,
  lead,
  onOpen,
}: {
  story: SearchStory;
  terms: string[];
  lead: boolean;
  onOpen: () => void;
}) {
  const matchingPoint = story.keyPoints?.find((item) =>
    terms.some((term) =>
      normalize(item).includes(normalize(term)),
    ),
  );

  const matchingTags = (story.tags ?? []).filter((tag) =>
    terms.some((term) =>
      normalize(tag.name).includes(normalize(term)),
    ),
  );

  return (
    <Link
      href={`/article/${encodeURIComponent(story.slug)}`}
      onClick={onOpen}
      className={cn(
        "group grid gap-4 rounded-3xl border bg-card p-3 transition duration-500 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-[0_24px_50px_-30px_rgba(30,20,10,0.45)] sm:p-4",
        lead
          ? "sm:grid-cols-[minmax(0,18rem)_1fr] lg:grid-cols-[minmax(0,22rem)_1fr]"
          : "grid-cols-[5.5rem_minmax(0,1fr)] sm:grid-cols-[9rem_minmax(0,1fr)]",
      )}
    >
      <span
        className={cn(
          "relative overflow-hidden rounded-2xl bg-muted",
          lead
            ? "aspect-16/10"
            : "aspect-square sm:aspect-4/3",
        )}
      >
        {story.coverImage ? (
          <Image
            src={story.coverImage}
            alt=""
            fill
            loading={lead ? "eager" : "lazy"}
            sizes={
              lead
                ? "(min-width: 1024px) 22rem, 90vw"
                : "9rem"
            }
            className="object-cover transition duration-1000 group-hover:scale-105"
          />
        ) : null}

        {lead && (
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1.5 text-[11px] font-semibold text-neutral-900 backdrop-blur">
            Best match
          </span>
        )}
      </span>

      <span className="flex min-w-0 flex-col justify-center">
        <Meta story={story} />

        <span
          className={cn(
            "mt-2 font-semibold tracking-tight text-balance",
            lead
              ? "text-2xl leading-tight sm:text-3xl"
              : "line-clamp-2 text-base leading-snug sm:text-lg",
          )}
        >
          <Highlight
            text={story.title}
            terms={terms}
          />
        </span>

        <span
          className={cn(
            "mt-1.5 text-sm leading-relaxed text-muted-foreground",
            lead
              ? "line-clamp-3"
              : "line-clamp-2 max-sm:hidden",
          )}
        >
          <Highlight
            text={story.excerpt}
            terms={terms}
          />
        </span>

        {lead && matchingPoint && (
          <span className="mt-3 rounded-xl bg-muted/70 px-3 py-2 text-sm leading-relaxed">
            <span className="font-medium">
              Key point:{" "}
            </span>

            <Highlight
              text={matchingPoint}
              terms={terms}
            />
          </span>
        )}

        {matchingTags.length > 0 && (
          <span className="mt-3 flex flex-wrap gap-1.5">
            {matchingTags.map((tag) => (
              <span
                key={tag.name}
                className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
              >
                #{tag.name}
              </span>
            ))}
          </span>
        )}

        {lead && (
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold">
            Read the story

            <ArrowRight
              aria-hidden="true"
              className="size-4 transition-transform duration-500 group-hover:translate-x-1"
            />
          </span>
        )}
      </span>
    </Link>
  );
}


function GridCard({
  story,
  eager,
}: {
  story: SearchStory;
  eager: boolean;
}) {
  return (
    <Link
      href={`/article/${encodeURIComponent(story.slug)}`}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border bg-card transition duration-500 hover:-translate-y-1 hover:shadow-[0_30px_60px_-32px_rgba(30,20,10,0.45)]"
    >
      <span className="relative aspect-16/10 overflow-hidden bg-muted">
        {story.coverImage ? (
          <Image
            src={story.coverImage}
            alt=""
            fill
            loading={eager ? "eager" : "lazy"}
            sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
            className="object-cover transition duration-1000 group-hover:scale-105"
          />
        ) : null}

        <span className="absolute bottom-3 right-3 grid size-9 translate-y-2 place-items-center rounded-full bg-white text-neutral-950 opacity-0 shadow-lg transition duration-500 group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowUpRight
            aria-hidden="true"
            className="size-4"
          />
        </span>
      </span>

      <span className="flex flex-1 flex-col p-4">
        <Meta story={story} />

        <span className="mt-2 text-lg font-semibold leading-snug tracking-tight">
          {story.title}
        </span>

        <span className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {story.excerpt}
        </span>
      </span>
    </Link>
  );
}
