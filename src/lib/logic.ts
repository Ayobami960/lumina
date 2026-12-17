export type ArticleStatusName = "DRAFT" | "PUBLISHED" | "SCHEDULED";

export type QuizQuestion = {
  prompt: string;
  choices: string[];
  answer: number;
};

export type RichNode = {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: {
    type?: string;
    attrs?: Record<string, unknown>;
  }[];
  content?: RichNode[];
};

export type RichDoc = {
  type: "doc";
  content: RichNode[];
};

const SAFE_URL = /^(https?:\/\/|mailto:|\/upload\/)/i;

export function slugify(input: string): string {
  const slug = input
    .toLocaleLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

  return slug || "story";
}

export function isPublic(
  status: ArticleStatusName,
  scheduledAt: Date | null,
  now = new Date(),
): boolean {
  if (status === "PUBLISHED") return true;

  if (
    status === "SCHEDULED" &&
    scheduledAt instanceof Date &&
    !Number.isNaN(scheduledAt.getTime()) &&
    scheduledAt.getTime() <= now.getTime()
  ) {
    return true;
  }

  return false;
}

export function scoreQuiz(
  questions: QuizQuestion[],
  answers: number[],
): {
  score: number;
  total: number;
  detail: boolean[];
} {
  const detail = questions.map(
    (question, index) => answers[index] === question.answer,
  );

  return {
    score: detail.filter(Boolean).length,
    total: questions.length,
    detail,
  };
}

function safeUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();

  if (!trimmed || trimmed.startsWith("//")) return null;
  if (!SAFE_URL.test(trimmed)) return null;

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);

      if (url.protocol !== "https:" && url.protocol !== "http:") {
        return null;
      }

      return url.toString();
    } catch {
      return null;
    }
  }

  if (/^mailto:/i.test(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith("/upload/")) {
    return trimmed;
  }

  return null;
}

export function sanitizeDoc(input: unknown): RichDoc {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { type: "doc", content: [] };
  }

  const source = input as RichNode;

  const content = Array.isArray(source.content)
    ? source.content.flatMap((node) => {
        const sanitized = sanitizeNode(node);
        return sanitized ? [sanitized] : [];
      })
    : [];

  return {
    type: "doc",
    content,
  };
}

function sanitizeNode(node: unknown): RichNode | null {
  if (!node || typeof node !== "object" || Array.isArray(node)) {
    return null;
  }

  const source = node as RichNode;

  if (typeof source.type !== "string") return null;

  if (source.type === "table" && !source.content?.length) {
    return null;
  }

  const next: RichNode = {
    type: source.type,
  };

  if (typeof source.text === "string") {
    next.text = source.text;
  }

  if (source.attrs && typeof source.attrs === "object") {
    const attrs = { ...source.attrs };

    if ("href" in attrs) {
      const href = safeUrl(attrs.href);

      if (href) {
        attrs.href = href;
      } else {
        delete attrs.href;
      }
    }

    if ("src" in attrs) {
      const src = safeUrl(attrs.src);

      if (src) {
        attrs.src = src;
      } else {
        delete attrs.src;
      }
    }

    next.attrs = attrs;
  }

  if (Array.isArray(source.marks)) {
    next.marks = source.marks.flatMap((mark) => {
      if (!mark || typeof mark !== "object") return [];

      if (mark.type !== "link") {
        return [{ ...mark }];
      }

      const href = safeUrl(mark.attrs?.href);

      if (!href) return [];

      return [
        {
          type: "link",
          attrs: {
            ...mark.attrs,
            href,
          },
        },
      ];
    });
  }

  if (Array.isArray(source.content)) {
    next.content = source.content.flatMap((child) => {
      const sanitized = sanitizeNode(child);
      return sanitized ? [sanitized] : [];
    });
  }

  return next;
}

export function plainText(node: unknown): string {
  if (!node || typeof node !== "object" || Array.isArray(node)) {
    return "";
  }

  const current = node as RichNode;
  const own = typeof current.text === "string" ? current.text : "";

  const children = Array.isArray(current.content)
    ? current.content.map(plainText).filter(Boolean).join(" ")
    : "";

  return `${own} ${children}`
    .replace(/\$+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function readingMinutes(doc: unknown): number {
  const words = plainText(doc).split(/\s+/).filter(Boolean).length;

  return Math.max(1, Math.round(words / 220));
}

export function youtubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");

    let id: string | null = null;

    if (host === "youtu.be") {
      id = parsed.pathname.split("/").filter(Boolean)[0] ?? null;
    } else if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com"
    ) {
      id =
        parsed.searchParams.get("v") ??
        parsed.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?]+)/)?.[1] ??
        null;
    }

    if (!id || !/^[A-Za-z0-9_-]{6,20}$/.test(id)) {
      return null;
    }

    return id;
  } catch {
    return null;
  }
}

const INLINE =
  /\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)/g;

/**
 * Converts a small Markdown inline subset into Tiptap text nodes.
 * Supports bold, inline code, and safe links.
 */
export function inlineNodes(text: string): RichNode[] {
  const nodes: RichNode[] = [];
  let last = 0;

  for (const match of text.matchAll(INLINE)) {
    const index = match.index ?? 0;

    if (index > last) {
      nodes.push({
        type: "text",
        text: text.slice(last, index),
      });
    }

    const [, bold, code, label, rawHref] = match;

    if (bold) {
      nodes.push({
        type: "text",
        text: bold,
        marks: [{ type: "bold" }],
      });
    } else if (code) {
      nodes.push({
        type: "text",
        text: code,
        marks: [{ type: "code" }],
      });
    } else if (label && rawHref) {
      const href = safeUrl(rawHref);

      if (href) {
        nodes.push({
          type: "text",
          text: label,
          marks: [
            {
              type: "link",
              attrs: { href },
            },
          ],
        });
      } else {
        nodes.push({
          type: "text",
          text: match[0],
        });
      }
    }

    last = index + match[0].length;
  }

  if (last < text.length) {
    nodes.push({
      type: "text",
      text: text.slice(last),
    });
  }

  return nodes.filter((node) => Boolean(node.text));
}

function paragraphNode(text: string): RichNode {
  return {
    type: "paragraph",
    content: inlineNodes(text),
  };
}

function tableNode(lines: string[]): RichNode {
  const rows = lines
    .filter(
      (line) =>
        !/^\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)*\|?$/.test(line),
    )
    .map((line) =>
      line
        .replace(/^\||\|$/g, "")
        .split("|")
        .map((cell) => cell.trim()),
    );

  return {
    type: "table",
    content: rows.map((cells, rowIndex) => ({
      type: "tableRow",
      content: cells.map((cell) => ({
        type: rowIndex === 0 ? "tableHeader" : "tableCell",
        attrs: {
          colspan: 1,
          rowspan: 1,
          colwidth: null,
        },
        content: [paragraphNode(cell)],
      })),
    })),
  };
}

function blockNodes(block: string): RichNode[] {
  const text = block.trim();

  if (!text) return [];

  const lines = text.split("\n");

  const heading = /^(#{2,3})\s+(.+)$/.exec(text);

  if (heading && lines.length === 1) {
    return [
      {
        type: "heading",
        attrs: {
          level: heading[1].length,
        },
        content: inlineNodes(heading[2].trim()),
      },
    ];
  }

  if (text === "---" || text === "***" || text === "___") {
    return [{ type: "horizontalRule" }];
  }

  if (text.startsWith("```")) {
    const firstLine = lines[0] ?? "";
    const hasClosingFence =
      lines.length > 1 && lines[lines.length - 1]?.startsWith("```");

    const body = lines
      .slice(1, hasClosingFence ? -1 : undefined)
      .join("\n");

    const language = firstLine.slice(3).trim() || null;

    return [
      {
        type: "codeBlock",
        attrs: { language },
        content: body
          ? [{ type: "text", text: body }]
          : [],
      },
    ];
  }

  if (lines.every((line) => /^\s*>/.test(line))) {
    const quote = lines
      .map((line) => line.replace(/^\s*>\s?/, ""))
      .join("\n");

    return [
      {
        type: "blockquote",
        content: quote
          .split(/\n{2,}/)
          .filter(Boolean)
          .map(paragraphNode),
      },
    ];
  }

  if (lines.every((line) => line.trimStart().startsWith("|"))) {
    return [tableNode(lines.map((line) => line.trim()))];
  }

  const bullet = lines.every((line) => /^[-*]\s+/.test(line));
  const ordered = lines.every((line) => /^\d+[.)]\s+/.test(line));

  if (bullet || ordered) {
    return [
      {
        type: bullet ? "bulletList" : "orderedList",
        ...(ordered ? { attrs: { start: 1 } } : {}),
        content: lines.map((line) => ({
          type: "listItem",
          content: [
            paragraphNode(
              line.replace(/^([-*]|\d+[.)])\s+/, ""),
            ),
          ],
        })),
      },
    ];
  }

  return [paragraphNode(text)];
}

/**
 * Converts a small Markdown subset into a Tiptap document.
 */
export function docFromParagraphs(paragraphs: string[]): RichDoc {
  return {
    type: "doc",
    content: paragraphs.flatMap((paragraph) => {
      const trimmed = paragraph.trim();

      if (!trimmed) return [];

      if (trimmed.startsWith("```")) {
        return blockNodes(trimmed);
      }

      return trimmed
        .split(/\n{2,}/)
        .flatMap(blockNodes);
    }),
  };
}

export function monthCounts(
  dates: readonly Date[],
  year: number,
): number[] {
  const counts = Array<number>(12).fill(0);

  for (const date of dates) {
    if (
      date instanceof Date &&
      !Number.isNaN(date.getTime()) &&
      date.getFullYear() === year
    ) {
      counts[date.getMonth()] += 1;
    }
  }

  return counts;
}

/**
 * Returns the current month's count minus the previous month's count.
 */
export function monthChange(
  dates: readonly Date[],
  now: Date,
): number {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    return 0;
  }

  const month = now.getMonth();
  const year = now.getFullYear();

  const previousMonth = month === 0 ? 11 : month - 1;
  const previousYear = month === 0 ? year - 1 : year;

  let current = 0;
  let previous = 0;

  for (const date of dates) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
      continue;
    }

    const dateYear = date.getFullYear();
    const dateMonth = date.getMonth();

    if (dateYear === year && dateMonth === month) {
      current += 1;
    } else if (
      dateYear === previousYear &&
      dateMonth === previousMonth
    ) {
      previous += 1;
    }
  }

  return current - previous;
}

export type ChatTurn = {
  role: string;
  content: string;
};

export function alternatingTurns(
  turns: readonly ChatTurn[],
): ChatTurn[] {
  const result: ChatTurn[] = [];

  for (const turn of turns) {
    if (turn.role !== "user" && turn.role !== "assistant") {
      continue;
    }

    if (!result.length && turn.role !== "user") {
      continue;
    }

    const last = result[result.length - 1];

    if (last?.role === turn.role) {
      result[result.length - 1] = {
        role: turn.role,
        content: `${last.content}\n\n${turn.content}`,
      };
    } else {
      result.push({
        role: turn.role,
        content: turn.content,
      });
    }
  }

  return result;
}

export type OutlineItem = {
  id: string;
  text: string;
  level: 2 | 3;
};

/**
 * Generates unique IDs for H2 and H3 headings in document order.
 */
export function articleOutline(doc: RichDoc): OutlineItem[] {
  const seen = new Map<string, number>();
  const outline: OutlineItem[] = [];

  function visit(nodes: RichNode[]): void {
    for (const node of nodes) {
      if (node.type === "heading") {
        const text = (node.content ?? [])
          .map((part) => plainText(part))
          .join("")
          .trim();

        const level = node.attrs?.level;

        if (text && (level === 2 || level === 3)) {
          const base = slugify(text);
          const count = seen.get(base) ?? 0;

          seen.set(base, count + 1);

          outline.push({
            id: count === 0 ? base : `${base}-${count + 1}`,
            text,
            level,
          });
        }
      }

      if (Array.isArray(node.content) && node.content.length) {
        visit(node.content);
      }
    }
  }

  visit(doc.content);

  return outline;
}

/**
 * Adds outline IDs to rendered H2/H3 HTML tags in document order.
 */
export function withHeadingIds(
  html: string,
  outline: OutlineItem[],
): string {
  let index = 0;

  return html.replace(
    /<h([23])(?=[\s>])([^>]*)>/gi,
    (match, level: string, attributes: string) => {
      const item = outline[index];

      if (!item || String(item.level) !== level) {
        return match;
      }

      index += 1;

      const cleanAttributes = attributes.replace(
        /\s+id=(["']).*?\1/gi,
        "",
      );

      return `<h${level}${cleanAttributes} id="${item.id}">`;
    },
  );
}

export type Recommendable = {
  id: string;
  authorId?: string;
  categoryName: string;
  categorySlug: string;
  viewCount: number;
  tags: readonly {
    name: string;
    slug: string;
  }[];
};

export type Recommendation<T> = {
  story: T;
  reason: string;
};

export function recommend<T extends Recommendable>(
  pool: readonly T[],
  basis: readonly Recommendable[],
  {
    limit = 4,
    exclude = [],
    followed = {
      categorySlugs: [],
      authorIds: [],
    },
  }: {
    limit?: number;
    exclude?: readonly string[];
    followed?: {
      categorySlugs: readonly string[];
      authorIds: readonly string[];
    };
  } = {},
): Recommendation<T>[] {
  if (limit <= 0 || pool.length === 0) {
    return [];
  }

  const seen = new Set(basis.map((story) => story.id));
  const skipped = new Set(exclude);

  const categoryWeight = new Map<string, number>();
  const tagWeight = new Map<string, number>();

  basis.forEach((story, index) => {
    const weight = 1 / (1 + index * 0.3);

    categoryWeight.set(
      story.categorySlug,
      (categoryWeight.get(story.categorySlug) ?? 0) + weight,
    );

    for (const tag of story.tags) {
      tagWeight.set(
        tag.slug,
        (tagWeight.get(tag.slug) ?? 0) + weight,
      );
    }
  });

  const unseen = pool.filter((story) => !seen.has(story.id));
  const fresh = unseen.filter((story) => !skipped.has(story.id));

  const candidates =
    fresh.length >= limit
      ? fresh
      : [
          ...fresh,
          ...unseen.filter((story) => skipped.has(story.id)),
        ];

  if (!candidates.length) return [];

  const maxViews = Math.max(
    1,
    ...pool.map((story) => Math.max(0, story.viewCount)),
  );

  const scored = candidates.map((story) => {
    const category =
      3 * (categoryWeight.get(story.categorySlug) ?? 0);

    const best = story.tags.reduce<{
      name: string;
      weight: number;
    } | null>((top, tag) => {
      const weight = tagWeight.get(tag.slug) ?? 0;

      return weight > (top?.weight ?? 0)
        ? { name: tag.name, weight }
        : top;
    }, null);

    const tags =
      2 *
      story.tags.reduce(
        (sum, tag) =>
          sum + (tagWeight.get(tag.slug) ?? 0),
        0,
      );

    const rank = pool.indexOf(story);

    const byFollowedAuthor = Boolean(
      story.authorId &&
        followed.authorIds.includes(story.authorId),
    );

    const inFollowedSection =
      followed.categorySlugs.includes(story.categorySlug);

    const score =
      category +
      tags +
      (byFollowedAuthor ? 2.5 : 0) +
      (inFollowedSection ? 2 : 0) +
      Math.max(0, story.viewCount) / maxViews +
      0.5 +
      (1 - rank / pool.length);

    const reason = byFollowedAuthor
      ? "From a writer you follow"
      : inFollowedSection
        ? `You follow ${story.categoryName}`
        : category > 0 && category >= tags
          ? `Because you read ${story.categoryName}`
          : best
            ? `Tagged ${best.name}`
            : basis.length ||
                followed.authorIds.length ||
                followed.categorySlugs.length
              ? "Something different"
              : "Popular with readers";

    return {
      story,
      reason,
      score,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  const picked: typeof scored = [];
  const perCategory = new Map<string, number>();

  for (const item of scored) {
    if (picked.length >= limit) break;

    const count =
      perCategory.get(item.story.categorySlug) ?? 0;

    if (count >= 2) continue;

    perCategory.set(item.story.categorySlug, count + 1);
    picked.push(item);
  }

  for (const item of scored) {
    if (picked.length >= limit) break;

    if (!picked.includes(item)) {
      picked.push(item);
    }
  }

  return picked.map(({ story, reason }) => ({
    story,
    reason,
  }));
}

function clip(sentence: string, max: number): string {
  if (sentence.length <= max) return sentence;

  const cut = sentence.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  const shortened =
    lastSpace > 0 ? cut.slice(0, lastSpace) : cut;

  return `${shortened.replace(/[.;:,]$/, "")}…`;
}

function leadSentences(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((block) => block.replace(/\$+/g, "").trim())
    .filter((block) => block.length >= 60)
    .map((block) => {
      const sentences =
        block.match(/[^.!?]+[.!?]+(?=\s|$)/g) ?? [block];

      let lead = "";

      for (const sentence of sentences) {
        lead = `${lead} ${sentence.trim()}`.trim();

        if (lead.length >= 60) break;
      }

      return lead || block;
    });
}

export function draftDek(text: string): string {
  const first = leadSentences(text)[0];

  return first ? clip(first, 220) : "";
}

export function draftKeyPoints(
  text: string,
  limit = 3,
): string[] {
  if (limit <= 0) return [];

  const leads = leadSentences(text);

  if (!leads.length) return [];

  if (leads.length <= limit) {
    return leads.map((lead) => clip(lead, 220));
  }

  if (limit === 1) {
    return [clip(leads[0], 220)];
  }

  const step = (leads.length - 1) / (limit - 1);

  return Array.from({ length: limit }, (_, index) =>
    clip(leads[Math.round(index * step)]!, 220),
  );
}