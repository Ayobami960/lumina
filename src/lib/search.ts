
export type Searchable = {
  title: string;
  excerpt: string;
  categoryName: string;
  authorName: string;
  tags: readonly { name: string }[];
  keyPoints?: readonly string[];
};

export type SearchHit<T> = {
  story: T;
  score: number;
  terms: string[];
  coverage: number;
};

export type SearchTiers<T> = {
  top: SearchHit<T>[];
  related: SearchHit<T>[];
};

const STOP = new Set(
  `a an and any are about as at be by can could do does for from get give
  have help how i in into is it its me more my of on or out please read
  reading recommend should show some something stories story tell then
  that their there these this those to sent was what when where who why
  will would you your`.split(/\s+/),
);

const SYNONYMS: Record<string, string[]> = {
  ai: ["model", "models", "llm", "inference", "assistant", "machine"],
  ml: ["ai", "model", "models", "inference"],
  llm: ["ai", "model", "models", "inference"],
  ux: ["design", "interface", "ui"],
  ui: ["design", "interface"],
  typography: ["type", "interface", "font"],
  font: ["type", "interface"],
  fonts: ["type", "interface"],
  devops: ["deploy", "development", "pipeline", "pipelines"],
  deploy: ["development", "deploys", "pipeline", "pipelines"],
  ci: ["pipeline", "pipelines", "deploy"],
  offline: ["local-first", "local"],
  sync: ["local-first", "offline"],
  podcast: ["audio", "listen"],
  meetings: ["meeting", "status"],
  pm: ["product", "roadmap", "roadmaps"],
  roadmap: ["roadmaps", "product"],
  writing: ["notebook", "sentence"],
};

const FIELDS: {
  weight: number;
  pick: (story: Searchable) => string;
}[] = [
  {
    weight: 4,
    pick: (story) => story.title,
  },
  {
    weight: 3,
    pick: (story) => story.categoryName,
  },
  {
    weight: 2.5,
    pick: (story) => story.tags.map((tag) => tag.name).join(" "),
  },
  {
    weight: 2,
    pick: (story) => story.authorName,
  },
  {
    weight: 1.2,
    pick: (story) => story.excerpt,
  },
  {
    weight: 0.8,
    pick: (story) => (story.keyPoints ?? []).join(" "),
  },
];

/**
 * Normalizes text for consistent searching.
 * Handles casing, accented characters and punctuation.
 */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extracts unique searchable words from a query.
 */
export function queryTerms(query: string): string[] {
  return [
    ...new Set(
      normalize(query)
        .split(/\s+/)
        .filter((word) => word.length > 1 && !STOP.has(word)),
    ),
  ];
}

/**
 * Keeps meaningful search terms even when the query
 * contains only stop words.
 */
function searchTerms(query: string): string[] {
  const terms = queryTerms(query);

  if (terms.length > 0) {
    return terms;
  }

  return [
    ...new Set(
      normalize(query)
        .split(/\s+/)
        .filter((word) => word.length > 1),
    ),
  ];
}

/**
 * Calculates Levenshtein distance with an early exit.
 */
function distance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) {
    return limit + 1;
  }

  let previous = Array.from(
    { length: b.length + 1 },
    (_, index) => index,
  );

  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    let best = i;

    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;

      current[j] = Math.min(
        previous[j]! + 1,
        current[j - 1]! + 1,
        previous[j - 1]! + cost,
      );

      best = Math.min(best, current[j]!);
    }

    if (best > limit) {
      return limit + 1;
    }

    previous = current;
  }

  return previous[b.length]!;
}

/**
 * Determimes how much spelling variation is acceptable.
 */
function tolerance(word: string): number {
  if (word.length >= 7) return 2;
  if (word.length >= 4) return 1;

  return 0;
}

/**
 * Scores how closely a query term matches searchable words.
 */
function termScore(
  term: string,
  words: string[],
  text: string,
  allowPrefix: boolean,
): [number, string | null] {
  if (words.includes(term)) {
    return [1, term];
  }

  if (term.includes("-") && text.includes(term)) {
    return [1, term];
  }

  const prefixed = words.find((word) => {
    if (allowPrefix && term.length >= 2) {
      return word.startsWith(term);
    }

    return (
      term.length >= 4 &&
      word.length > 4 &&
      word.startsWith(term)
    );
  });

  if (prefixed) {
    return [allowPrefix ? 0.8 : 0.7, prefixed];
  }

  const limit = tolerance(term);

  if (!limit) {
    return [0, null];
  }

  const near = words.find(
    (word) => distance(term, word, limit) <= limit,
  );

  return near ? [0.55, near] : [0, null];
}

/**
 * Scores a story against a search query.
 */
export function scoreStory(
  story: Searchable,
  query: string,
): {
  score: number;
  terms: string[];
  coverage: number;
} {
  const terms = searchTerms(query);

  if (terms.length === 0) {
    return {
      score: 0,
      terms: [],
      coverage: 0,
    };
  }

  const fields = FIELDS.map((field) => {
    const text = normalize(field.pick(story));

    return {
      weight: field.weight,
      text,
      words: text.split(/\s+/).filter(Boolean),
    };
  });

  const lastTyped = terms[terms.length - 1]!;

  let score = 0;
  let matched = 0;

  const hits = new Set<string>();

  for (const term of terms) {
    const variants = [term, ...(SYNONYMS[term] ?? [])];

    let best = 0;

    for (const variant of variants) {
      for (const field of fields) {
        const [strength, word] = termScore(
          variant,
          field.words,
          field.text,
          variant === lastTyped,
        );

        const synonymMultiplier = variant === term ? 1 : 0.7;

        const value =
          strength * field.weight * synonymMultiplier;

        if (word && strength > 0) {
          hits.add(word);
        }

        best = Math.max(best, value);
      }
    }

    if (best > 0) {
      matched += 1;
    }

    score += best;
  }

  if (matched === 0) {
    return {
      score: 0,
      terms: [],
      coverage: 0,
    };
  }

  const coverage = matched / terms.length;

  const normalizedQuery = normalize(query);
  const normalizedTitle = normalize(story.title);

  const phraseBonus =
    terms.length > 1 &&
    normalizedTitle.includes(normalizedQuery)
      ? 4
      : 0;

  // Phrase bonus is additive, not a multiplier.
  score =
    score * (0.4 + 0.6 * coverage) + phraseBonus;

  return {
    score,
    terms: [...hits],
    coverage,
  };
}

/**
 * Searches stories and returns results ordered by relevance.
 */
export function searchStories<T extends Searchable>(
  query: string,
  stories: readonly T[],
  minimum = 1.2,
): SearchHit<T>[] {
  if (!query.trim()) {
    return [];
  }

  return stories
    .map((story, index) => ({
      story,
      index,
      ...scoreStory(story, query),
    }))
    .filter((hit) => hit.score >= minimum)
    .sort(
      (a, b) =>
        b.score - a.score || a.index - b.index,
    )
    .map(({ story, score, terms, coverage }) => ({
      story,
      score,
      terms,
      coverage,
    }));
}

/**
 * Separates highly relevant results from related results.
 */
export function splitByStrength<T>(
  hits: readonly SearchHit<T>[],
): SearchTiers<T> {
  if (hits.length === 0) {
    return {
      top: [],
      related: [],
    };
  }

  const best = hits[0]!.score;

  const top: SearchHit<T>[] = [];
  const related: SearchHit<T>[] = [];

  for (const [index, hit] of hits.entries()) {
    const isStrong =
      index === 0 ||
      hit.score >= best * 0.45 ||
      (hit.coverage >= 0.6 && hit.score >= best * 0.25);

    if (isStrong) {
      top.push(hit);
    } else {
      related.push(hit);
    }
  }

  return {
    top,
    related,
  };
}

/**
 * Builds a vocabulary from available stories.
 * Used for spelling suggestions and query correction.
 */
export function vocabulary(
  stories: readonly Searchable[],
): string[] {
  const words = new Set<string>();

  for (const story of stories) {
    const searchableFields = [
      story.title,
      story.categoryName,
      story.authorName,
      ...story.tags.map((tag) => tag.name),
    ];

    for (const text of searchableFields) {
      for (const word of normalize(text).split(/\s+/)) {
        if (word.length > 3 && !STOP.has(word)) {
          words.add(word);
        }
      }
    }
  }

  return [...words];
}

/**
 * Suggests corrections for misspelled search terms.
 */
export function didYouMean(
  query: string,
  words: readonly string[],
): string | null {
  const terms = normalize(query)
    .split(/\s+/)
    .filter(Boolean);

  let changed = false;

  const fixed = terms.map((term) => {
    if (term.length < 4 || words.includes(term)) {
      return term;
    }

    let best: {
      word: string;
      cost: number;
    } | null = null;

    for (const word of words) {
      const cost = distance(term, word, 2);

      if (
        cost <= 2 &&
        (!best || cost < best.cost)
      ) {
        best = {
          word,
          cost,
        };
      }
    }

    if (!best) {
      return term;
    }

    changed = true;

    return best.word;
  });

  return changed ? fixed.join(" ") : null;
}
