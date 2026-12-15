import {
  normalize,
  queryTerms,
  searchStories,
  type Searchable,
} from "./search";

export type LibraryStory = Searchable & {
  slug: string;
  categorySlug: string;
  keyPoints: readonly string[];
  minutes: number;
  viewCount: number;
  publishedAt: string | null;
};

export type ReadingLength = "quick" | "any" | "deep";

export type ReaderPrefs = {
  topics: readonly string[];
  length: ReadingLength;
};

export type Turn = {
  role: string;
  content: string;
};

type Guide = {
  match: RegExp;
  answer: string;
};

export const SITE_GUIDE: Guide[] = [
  {
    match: /\b(what(?:'s| is)|tell me about|explain)\s+(?:lumina|this (?:site|place|publication|blog|magazine))\b|\bwho (?:are|is) (?:you|lumina)\b|\bwhat are you\b/i,
    answer: `Lumina is a clear publication about engineering, design, product, and the tools people actually finish.

Every story comes with key points, a listen mode, and a short quiz.

I'm the reader assistant. I've read the whole archive, so ask me for a topic, a quick read, a summary, or a place to start.

More on the [About page](/about).`,
  },
  {
    match: /^\s*(?:what can you do|how (?:do|does) (?:this|you|it) work|what do you know|how (?:do i|to) use (?:you|this))\s*[?!.]*\s*$/i,
    answer: `Here's what I can do:

- Find stories on a topic, even with typos.
- Summarize a story, or the one you're reading right now.
- Suggest a quick read, a deep read, or what's popular.
- Show stories by a particular writer.
- Answer questions about Lumina: accounts, the newsletter, quizzes, and listen mode.

Tune my picks with the sliders button at the top of this chat.`,
  },
  {
    match: /\b(write for|become a writer|be a writer|contribute|pitch|submit (?:a|an|my) (?:story|article|piece)|publish (?:a|an|my) (?:story|article|piece|guest post))\b/i,
    answer: `Writers work from the writer desk, where they draft, schedule, and publish stories.

To get started, [create an account](/register), then send the editors a short pitch through [Contact](/contact).

An admin can enable writer access for your account.`,
  },
  {
    match: /\b(newsletter|subscribe|unsubscribe|weekly email|email digest)\b/i,
    answer: `The [Lumina newsletter](/newsletter) sends the best stories once a week. Every email has a one-click unsubscribe link, and signed-in readers can switch it on or off in [Settings](/dashboard/settings).`,
  },
  {
    match: /\b(listen|audio|read (it )?(aloud|out loud)|text to speech|podcast)\b/i,
    answer: `Every story has a **Listen** button near the top. It reads the story aloud in your browser, so you can pause, skip, or carry on reading. Some stories may also include a recorded audio track.`,
  },
  {
    match: /\bquiz(zes)?\b|\btest (my|yourself)\b/i,
    answer: `Most stories end with a short quiz to check what stuck. When you're signed in, your scores are saved under [Quizzes](/dashboard/quizzes) so you can see how you're doing over time.`,
  },
  {
    match: /\b(forget|reset|change) (my )?password\b|\bpassword\b/i,
    answer: `You can [reset your password here](/forgot-password). We'll email you a link that works for one hour.`,
  },
  {
    match: /\b(sign ?up|register|create (an |my )?account|log ?in|sign ?in|account)\b/i,
    answer: `[Create a free account](/register) to save stories, follow writers and sections, keep your reading history, and get picks based on what you read. Already have an account? [Sign in](/login).`,
  },
  {
    match: /\b(follow(ing)?|notification?|alerts?)\b/i,
    answer: `Open any section or writer page and press **Follow**. New stories from them show up in your notifications, and your picks lean toward them. Manage everything under [Following](/dashboard/following).`,
  },
  {
    match: /\b(save|saved|bookmarks?|read later|reading list)\b/i,
    answer: `Press the bookmark icon on any story to save it. Saved stories wait for you on [your desk](/dashboard).`,
  },
  {
    match: /\b(history|what (have|did) i read|recently read)\b/i,
    answer: `Everything you've opened while signed in is listed in [History](/dashboard/history), newest first.`,
  },
  {
    match: /\bcomments?\b|\bcommenting\b/i,
    answer: `Signed-in readers can comment at the bottom of every story. Comments are moderated, and you can delete your own at any time.`,
  },
  {
    match: /\b(contact|support|feedback|report (?:a )?(?:bug|problem|issue)|talk to (?:a )?human|reach the editors)\b/i,
    answer: `You can reach the editors through the [Contact page](/contact). Pick a topic, leave a note, and someone will reply by email.`,
  },
  {
    match: /\b(privacy|my data|cookies?|terms(?: of (?:use|service))?)\b/i,
    answer: `The [Privacy policy](/privacy) explains what Lumina stores and why, and the [Terms](/terms) cover the rules of the road. Chats are saved to your device, or to your account when you're signed in.`,
  },
  {
    match: /\b(rss|feed reader)\b/i,
    answer: `Lumina has an [RSS feed](/feed.xml) with published stories. Paste it into any feed reader.`,
  },
];

const RE = {
  thanks: /^\s*(?:thanks|thank you|thx|ty|cheers|great|perfect|awesome|ok|okay|cool|nice|got it)\b[\s!.]*$/i,
  hello: /^\s*(?:hi|hello|hey|yo|hiya|good morning|good afternoon|good evening)\b[\s!.]*(?:there|lumina)?[\s!.]*$/i,
  more: /^\s*(?:more|another(?: one)?|others?|anything else|show (?:me )?more|what else|next|again)[\s!.]*$/i,
  summary: /\b(?:summar(?:y|ize|ise)|tl\s*;?dr|key (?:points|ideas|takeaways)|main (?:points|idea)|gist|recap|explain)\b/i,
  thisStory: /\b(?:this|the current|current) (?:story|article|piece|post|page)\b|\b(?:it|this)\b/i,
  related: /\b(?:read next|similar|more like (?:this|it)|related|what next)\b/i,
  quick: /\b(?:quick|short|brief|fast|coffee|under \d+|few minutes|[1-5] ?min(?:ute)?s?)\b/i,
  deep: /\b(?:long|deep|in-?depth|longread|long-read|weekend|detailed)\b/i,
  popular: /\b(?:popular|trending|most read|top|best|hot|favou?rites?)\b/i,
  latest: /\b(?:latest|newest|new|recent|fresh|today|this week|just published)\b/i,
  start: /\b(?:start|begin|first|recommend\w*|suggest\w*|pick|surprise|where should i)\b/i,
  sections: /\b(?:sections|categories|what topics|which topics do you cover|what do you cover)\b/i,
  writers: /\b(?:who writes|writers|authors|contributors)\b/i,
};

const line = (story: LibraryStory) =>
  `- [${story.title}](/article/${story.slug}) - ${story.categoryName} - ${story.minutes} min`;

const list = (stories: readonly LibraryStory[]) => stories.map(line).join("\n");

function prefWeight(story: LibraryStory, prefs?: ReaderPrefs) {
  if (!prefs) return 0;

  let weight = prefs.topics.includes(story.categorySlug) ? 1.5 : 0;
  if (prefs.length === "quick" && story.minutes <= 5) weight += 1.5;
  if (prefs.length === "deep" && story.minutes >= 6) weight += 1.5;
  return weight;
}

function linkedSlugs(turns: readonly Turn[]) {
  const slugs = new Set<string>();

  for (const turn of turns) {
    if (turn.role !== "assistant") continue;
    for (const match of turn.content.matchAll(/\/article\/([a-z0-9-]+)/g)) {
      if (match[1]) slugs.add(match[1]);
    }
  }

  return slugs;
}

function summary(story: LibraryStory) {
  const points = story.keyPoints.length
    ? `\n\n**Key points:**\n${story.keyPoints.map((point) => `- ${point}`).join("\n")}`
    : "";

  return `**${story.title}** — ${story.categoryName} — ${story.minutes} min read, by ${story.authorName}\n\n${story.excerpt}${points}\n\n[Read the full story](/article/${story.slug})`;
}

function sectionList(stories: readonly LibraryStory[]) {
  const sections = new Map<string, { name: string; count: number }>();

  for (const story of stories) {
    const entry = sections.get(story.categorySlug) ?? {
      name: story.categoryName,
      count: 0,
    };
    entry.count += 1;
    sections.set(story.categorySlug, entry);
  }

  return [...sections.entries()]
    .map(([slug, { name, count }]) =>
      `- [${name}](/category/${slug}) — ${count} ${count === 1 ? "story" : "stories"}`,
    )
    .join("\n");
}

function authorIn(question: string, stories: readonly LibraryStory[]) {
  const text = normalize(question);
  const words = new Set(text.split(/\W+/).filter(Boolean));
  const names = [...new Set(stories.map((story) => story.authorName))];

  return (
    names.find((name) => text.includes(normalize(name))) ??
    names.find((name) =>
      normalize(name)
        .split(/\W+/)
        .some((part) => part.length > 2 && words.has(part)),
    )
  );
}

function getTopic(question: string) {
  const modifiers = new RegExp(
    [RE.quick, RE.deep, RE.popular, RE.latest, RE.start].
      map((pattern) => `(?:${pattern.source})`).join("|"),
    "gi",
  );

  return question
    .replace(modifiers, " ")
    .replace(/\b(?:read|reads|reading|minutes?|mins?)\b/gi, " ")
    .replace(/[?!.,]+/g, " ")
    .trim();
}

export function librarianReply({
  question,
  stories,
  prefs,
  page,
  history = [],
}: {
  question: string;
  stories: readonly LibraryStory[];
  prefs?: ReaderPrefs;
  page?: LibraryStory | null;
  history?: readonly Turn[];
}): string {
  if (!stories.length) {
    return "Nothing is published yet. Check back once the first story is live.";
  }

  const text = normalize(question).trim();
  const shown = linkedSlugs(history);
  const liked = prefs?.topics.length
    ? stories.filter((story) => prefs.topics.includes(story.categorySlug))
    : [];
  const likedNames = [...new Set(liked.map((story) => story.categoryName))];

  if (RE.thanks.test(text)) {
    return "Happy reading. Ask me any time you want another story.";
  }

  if (RE.hello.test(text)) {
    return likedNames.length
      ? `Hi again! You're into ${likedNames.join(" and ")}, so I can start there, or you can ask me about anything else on Lumina.`
      : "Hi! Ask me for a topic, like design, AI, or deployment; a quick read; or a summary of any story.";
  }

  if (RE.more.test(text)) {
    const previous = [...history]
      .reverse()
      .find(
        (turn) =>
          turn.role === "user" &&
          !RE.more.test(normalize(turn.content)),
      );

    if (previous) {
      const remaining = stories.filter((story) => !shown.has(story.slug));
      if (!remaining.length) {
        return "That's everything I have on that for now. Try another topic, or ask what's popular.";
      }

      const again = librarianReply({
        question: previous.content,
        stories: remaining,
        prefs,
        page,
        history: [],
      });
      return again;
    }
  }

  const guide = SITE_GUIDE.find((entry) => entry.match.test(text));
  if (guide) return guide.answer;

  if (RE.sections.test(text)) {
    return `Lumina is organized into these sections:\n${sectionList(stories)}\n\nAsk me about any of them and I'll pick a story.`;
  }

  if (RE.writers.test(text)) {
    const counts = new Map<string, number>();
    for (const story of stories) {
      counts.set(story.authorName, (counts.get(story.authorName) ?? 0) + 1);
    }

    const writers = [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    return `These writers are on Lumina right now:\n${writers
      .map(([name, count]) => `- **${name}** — ${count} ${count === 1 ? "story" : "stories"}`)
      .join("\n")}\n\nAsk for stories by a particular writer, or browse [all writers](/authors).`;
  }

  const wantsSummary = RE.summary.test(text);
  const summaryQuery = text.replace(RE.summary, " ").trim();
  const aboutPage = Boolean(page) &&
    (RE.thisStory.test(text) || queryTerms(summaryQuery).length === 0);

  if (wantsSummary) {
    if (page && aboutPage) return summary(page);

    const [best] = searchStories(summaryQuery || text, stories, 2);
    if (best) return summary(best.story);
    if (page) return summary(page);

    return "Tell me which story to summarize. Paste its title, or open the story and ask me again from there.";
  }

  if (page && RE.related.test(text)) {
    const related = stories
      .filter((story) => story.slug !== page.slug)
      .map((story) => {
        const sharedTags = story.tags.filter((tag) =>
          page.tags.some((own) => own.name === tag.name),
        ).length;
        const score =
          (story.categorySlug === page.categorySlug ? 3 : 0) +
          sharedTags * 2 +
          prefWeight(story, prefs);
        return { story, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((item) => item.story);

    return related.length
      ? `If you liked **${page.title}**, read these next:\n${list(related)}`
      : `I couldn't find another story related to **${page.title}** yet.`;
  }

  const author = authorIn(question, stories);
  if (
    author &&
    /\b(?:by|from|written|wrote|author|writer|stories|articles|pieces)\b/i.test(text)
  ) {
    const own = stories.filter((story) => story.authorName === author);
    return `${author} has ${own.length} ${own.length === 1 ? "story" : "stories"} on Lumina:\n${list(own.slice(0, 5))}`;
  }

  const quick = RE.quick.test(text);
  const deep = RE.deep.test(text);
  const popular = RE.popular.test(text);
  const latest = RE.latest.test(text);
  const topic = getTopic(text);
  const hasTopic = queryTerms(topic).length > 0;
  const hits = hasTopic ? searchStories(topic, stories) : [];
  const matchedStories = hits.map((hit) => hit.story);
  let pool = hits.length ? matchedStories : [...stories];
  const noTopicMatch = hasTopic && hits.length === 0;

  if (quick || deep || popular || latest) {
    if (quick) pool = pool.filter((story) => story.minutes <= 5);
    if (deep) pool = pool.filter((story) => story.minutes >= 6);
    if (popular) pool = [...pool].sort((a, b) => b.viewCount - a.viewCount);
    if (latest) {
      pool = [...pool].sort((a, b) =>
        (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""),
      );
    }
    if (quick) pool = [...pool].sort((a, b) => a.minutes - b.minutes);
    if (deep) pool = [...pool].sort((a, b) => b.minutes - a.minutes);

    const labels = [
      quick ? "quick" : deep ? "longer" : "",
      popular ? "popular" : latest ? "newest" : "",
    ].filter(Boolean);
    const label = labels.join(" and ") || "recommended";

    if (!pool.length) {
      const fallback = [...stories]
        .sort((a, b) => b.viewCount - a.viewCount)
        .slice(0, 3);
      return `I don't have ${label} stories${hasTopic ? " on that topic" : ""} yet. Here's what's popular instead:\n${list(fallback)}`;
    }

    const intro = noTopicMatch
      ? `I couldn't find that topic, so here are ${label} stories instead:`
      : `Here are the ${label} stories${hits.length ? " on that topic" : ""}:`;

    return `${intro}\n${list(pool.slice(0, 4))}`;
  }

  if (hits.length) {
    const ranked = hits
      .map((hit) => ({
        story: hit.story,
        score: hit.score + prefWeight(hit.story, prefs),
      }))
      .sort((a, b) => b.score - a.score)
      .map((hit) => hit.story);

    const unseen = ranked.filter((story) => !shown.has(story.slug));
    const results = unseen.length ? unseen : ranked;
    const top = results.slice(0, 4);
    const lead = top.length === 1
      ? "I found one story on that:"
      : "Here's what Lumina has on that, best match first:";

    return `${lead}\n${list(top)}${results.length > 4 ? `\n\nThere are ${results.length - 4} more. Say "more" to see them.` : ""}`;
  }

  if (RE.start.test(text) || !queryTerms(text).length) {
    if (liked.length) {
      const picks = [...liked]
        .filter((story) => !shown.has(story.slug))
        .sort(
          (a, b) =>
            prefWeight(b, prefs) - prefWeight(a, prefs) ||
            b.viewCount - a.viewCount,
        );
      const results = picks.length ? picks : liked;
      return `Since you like ${likedNames.join(" and ")}, start with these:\n${list(results.slice(0, 3))}`;
    }

    const seenSections = new Set<string>();
    const tour = [...stories]
      .sort((a, b) => b.viewCount - a.viewCount)
      .filter((story) => {
        if (seenSections.has(story.categorySlug)) return false;
        seenSections.add(story.categorySlug);
        return true;
      });

    return `A good first loop around Lumina: one favourite from each section.\n${list(tour.slice(0, 4))}\n\nTell me what you like and I'll narrow it down.`;
  }

  const fallback = liked.length
    ? liked
    : [...stories].sort((a, b) => b.viewCount - a.viewCount);

  return `I couldn't find a story on "${question.trim().slice(0, 60)}" yet. ${liked.length ? "Here's something from a section you like:" : "Here's what readers like right now:"}\n${list(fallback.slice(0, 3))}\n\nYou can also ask me which sections Lumina covers.`;
}

export function guideForPrompt() {
  return SITE_GUIDE
    .map((entry) => `- ${entry.answer.replace(/\s+/g, " ").trim()}`)
    .join("\n");
}
