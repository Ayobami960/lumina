
"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { OutlineItem } from "@/lib/logic";

type ArticleTocProps = {
  items: OutlineItem[];
  minutes: number;
};

export function ArticleToc({ items, minutes }: ArticleTocProps) {
  const [active, setActive] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!items.length) return;

    let frame = 0;

    const measure = () => {
      cancelAnimationFrame(frame);

      frame = requestAnimationFrame(() => {
        const offset = Math.max(140, window.innerHeight * 0.3);

        let current: string | null = null;

        for (const item of items) {
          const heading = document.getElementById(item.id);

          if (!heading) continue;

          if (heading.getBoundingClientRect().top <= offset) {
            current = item.id;
          } else {
            break;
          }
        }

        setActive((previous) => {
          const next = current ?? items[0]?.id ?? null;
          return previous === next ? previous : next;
        });

        const article = document.getElementById("article-body");

        if (!article) return;

        const rect = article.getBoundingClientRect();
        const scrollableHeight = article.offsetHeight;

        if (scrollableHeight <= 0) return;

        const articleTop = window.scrollY + rect.top;
        const articleBottom = articleTop + scrollableHeight;
        const viewportPosition = window.scrollY + window.innerHeight * 0.6;

        const nextProgress =
          (viewportPosition - articleTop) /
          (articleBottom - articleTop);

        const normalized = Math.min(1, Math.max(0, nextProgress));

        setProgress((previous) =>
          Math.abs(previous - normalized) > 0.005 ||
          normalized === 0 ||
          normalized === 1
            ? normalized
            : previous
        );
      });
    };

    measure();

    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [items]);

  if (!items.length) return null;

  const remainingMinutes = Math.max(
    0,
    Math.ceil(minutes * (1 - progress))
  );

  return (
    <nav
      aria-label="On this page"
      className="rounded-2xl border border-border bg-card p-5 shadow-sm"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          On this page
        </p>

        <span className="text-xs tabular-nums text-muted-foreground">
          {progress >= 0.98 ? "Completed" : `${remainingMinutes} min left`}
        </span>
      </div>

      <div
        className="mt-4 h-1 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Article reading progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-200 ease-out"
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      <ol className="mt-5 space-y-1">
        {items.map((item) => {
          const isActive = active === item.id;

          return (
            <li key={item.id}>
              <a
                href={`#${encodeURIComponent(item.id)}`}
                aria-current={isActive ? "location" : undefined}
                onClick={() => setActive(item.id)}
                className={cn(
                  "relative block rounded-lg py-2 pr-2 text-sm leading-snug transition-colors",
                  "before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full",
                  item.level === 3 ? "pl-6 text-[13px]" : "pl-3",
                  isActive
                    ? "bg-muted/70 font-medium text-foreground before:bg-primary"
                    : "text-muted-foreground before:bg-transparent hover:bg-muted/50 hover:text-foreground"
                )}
              >
                {item.text}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
