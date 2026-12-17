
import assert from "node:assert/strict";
import { cloudinaryImage, cloudinarySignature, mediaFolder} from "./cloudinary-utils";
import { didYouMean, searchStories, splitByStrength, vocabulary } from "./search";
import { librarianReply, type LibraryStory } from "./librarian";
import { applyReaction, approval, buildThreads, countComments, insertComment, removeComment, sortThreads, updateComment } from "./conversation";
import { alternatingTurns, articleOutline, docFromParagraphs, draftDek, draftKeyPoints,
    isPublic, monthChange, recommend, sanitizeDoc, scoreQuiz, slugify,
    withHeadingIds, youtubeId
 } from "./logic";

 assert.equal(cloudinarySignature({ timestamp: 1315060510, folder: "lumina"}, "abcd"),
"b449b168941ccdf27dd8323d9f51001f3c7eba75");
assert.equal(
    cloudinaryImage("https://res.cloudinary.com/demo/image/upload/v1/lumina/cat.jpg",
        "lumina/cat", "demo"
    )?.hostname,
    "res.cloudinary.com"
);
assert.equal(cloudinaryImage(
    "https://res.cloudinary.com/other/image/upload/v1/lumina/cat.jpg",
     "lumina/cat", "demo"
), null)
assert.equal(mediaFolder("ui"), "lumina/ui");
assert.equal(
    cloudinaryImage("https://res.cloudinary.com/demo/image/upload/v1/lumina/ui/cat.jpg",
        "lumina/ui/cat", "demo", mediaFolder("ui"))?.hostname,
        "res.cloudinary.com",
);

// Another writer image cannot be claimed.
assert.equal(cloudinaryImage(
    "https://res.cloudinary.com/demo/image/upload/v1/lumina/cat.jpg", 
     "lumina/cat", "demo",
     mediaFolder("ui")
), null)
assert.equal(cloudinaryImage("https://res.cloudinary.com/demo/image/upload/v1/lumina/cat.jpg",
"lumina.cat", "demo", mediaFolder("ui")), null);

assert.equal(slugify("Hello, Lumina!"), "hello-lumina");
assert.equal(slugify(" "), "story");

assert.equal(isPublic("PUBLISHED", null), true);
assert.equal(isPublic("DRAFT", null), false);
const now = new Date("2026-01-01T00:00:00.000Z");
assert.equal(isPublic("SCHEDULED", new Date(now.getTime() + 1), now), false);
assert.equal(isPublic("SCHEDULED", new Date(now.getTime() - 1), now), true);
assert.equal(isPublic("SCHEDULED", null), false);

const right = scoreQuiz([{ prompt: "q", choices: ["a", "b"], answer: 1}], [1]);
assert.equal(right.score, 1);
assert.deepEqual(right.detail, [true]);
const wrong = scoreQuiz([{ prompt: "q", choices: ["a", "b"], answer: 1}], [0]);
assert.equal(wrong.score, 0);


const cleaned = sanitizeDoc({
    type: "doc",
    content: [
        {
            type: "paragraph",
            content: [
                {
                    type: "text",
                    text: "Hi",
                    marks: [{ type: "link", attrs: { href: "javascript:alert(1)"}}],
                },
            ],
        },
        { type: "image", attrs: { src: "https://images.unsplash.com/photo.jpg"}},
        { type: "image", attrs: { src: "javascript:alert(1)"},}
    ],
});
const encoded = JSON.stringify(cleaned);
assert.equal(encoded.includes("javascript:"), false);
assert.equal(encoded.includes("https://images.unsplash.com/photo.jpg"), true);

assert.equal(youtubeId("https://www.youtube.com/watch?v=abc123xyz_0"), "abc123xyz_0");

const story = docFromParagraphs(['## The release', 'A short note.']);
assert.equal(story.content?.[0]?.type, "heading");
assert.deepEqual(articleOutline(story), [{ id: "the-release", text: "The release", level: 2}])

const rich = docFromParagraphs([
    "## Steps\n\n### Steps",
    "- one **bold**\n- tow `code`",
    "| Stage | Owner |\n| --- |\n| Build | CI |",
    "> Quoted line",
    "1. first\n2. second",
    "___",
    "[Read](https://example.com) and [bad](javascript:alert(1))" 
]);
assert.deepEqual(
    rich.content.map((node) => node.type),
    ["heading", "heading", "bulletList", "table", "blockquote", "orderedList", "horizontalRule", "paragraph"]
);

assert.deepEqual(articleOutline(rich).map((item) => item.id), ["steps", "steps-2"]);
const none = { likes: 4, dislikes: 1, mime: null} as const;
const liked = applyReaction(none, "LIKE");
assert.deepEqual(liked, { likes: 5, dislikes: 1, mime: "LIKE"});
assert.deepEqual(applyReaction(liked, "DISLIKE"), { likes: 4, dislikes: 2, mime: "DISLIKE"});

assert.deepEqual(applyReaction(liked, "LIKE"), none);
assert.equal(approval(liked),  83);
assert.equal(approval({ likes: 0, dislikes: 0, mime: null}), null);

const person = { id: "u", name: "5am", slug: null, image: null, role: "USER" as const};
const flat = [
    { id: "a", body: "first", createdAt: "2026-01-01T00:00:00Z", parentId: null, author: person, likes: 0, liked: false},
    { id: "b", body: "popular", createdAt: "2026-01-02T00:00:00Z", parentId: null, author: person, likes: 3, liked: false},
    { id: "c", body: "late reply", createdAt: "2026-01-04T00:00:00Z", parentId: "a", author: person, likes: 0, liked: false},
    { id: "d", body: "early reply", createdAt: "2026-01-03T00:00:00Z", parentId: "a", author: person, likes: 0, liked: false},
    { id: "e", body: "orphan", createdAt: "2026-01-05T00:00:00Z", parentId: "gone", author: person, likes: 0, liked: false},
];
const threads = buildThreads(flat);
assert.deepEqual(threads.map((thread) => thread.id), ["a", "b"]);
assert.deepEqual(threads[0].replies.map((reply) => reply.id), ["d", "c"]);
assert.equal(countComments(threads), 4);
assert.deepEqual(sortThreads(threads, "top").map((thread) => thread.id), ["b", "a"]);
assert.deepEqual(sortThreads(threads, "newest").map((thread) => thread.id), ["b", "a"]);
assert.equal(updateComment(threads, "c", (item) => ({ ...item, likes: 9 }))[0].replies[1].likes, 9);
assert.equal(countComments(removeComment(threads, "d")), 3);
const reply = { ...flat[0], id: "f", parentId: "b", replies: []};
assert.equal(insertComment(threads, reply)[1].replies[0].id, "f");
assert.equal(insertComment(threads, { ...reply, parentId: null})[0].id, "f");

const fenced = docFromParagraphs(["```yaml\nstages: [build]\n\nbuild:\n run: make\n```"]);
assert.equal(fenced.content.length, 1);
assert.equal(fenced.content[0].type, "codeBlock");
assert.equal(fenced.content[0].attrs?.language, "yaml");
assert.equal(fenced.content[0].content?.[0].text, "stages: [build]\n\nbuild:\n run: make");
assert.equal(rich.content[2].content?.[0].content?.[0].content?.[1].marks?.[0].type, "bold");
assert.equal(rich.content[3].content?.length, 2);
assert.equal(rich.content[3].content?.[0].content?.[0].type, "tableHeader");
assert.equal(rich.content[7].content?.[0].marks?.[0].attrs?.href, "https://example.com/");
assert.equal(rich.content[5].content?.some((node) => node.marks?.length && node.text == "bad"), false);

assert.equal(
    withHeadingIds(`<h2>Steps</h2><h3 class="x">Steps</h3>`, articleOutline(rich)),
    `<h2 id="steps">Steps</h2><h3 class="x" id="steps-2">Steps</h3>`,
);
assert.equal(youtubeId("https://youtu.be/abc123XYZ_0"), "abc123XYZ_0");
assert.equal(youtubeId("https://example.com/watch?v=abc123XYZ_0"), null);

const january = new Date(2026, 0, 15);
const decoder = new Date(2025, 11, 2);
assert.deepEqual(
  monthChange(
    [january, january, decoder],
    new Date(2026, 0, 20)
  ),
    1
);
assert.equal(monthChange([january, january, decoder], new Date(2026, 0, 20)), 1);
assert.equal(monthChange([january], new Date(2025, 5, 1)), 0);


assert.deepEqual(
    alternatingTurns([
        {role: "assistant", content: "old answer"},
        {role: "user", content: "a"},
        {role: "user", content: "b"},
        {role: "assistant", content: "c"},
        {role: "user", content: "d"},
    ]).map((turn) => turn.role),
    ["user", "assistant", "user"],
);
assert.equal(alternatingTurns([{ role: "user", content: "a"}, { role: "user", content: "b"}])[0]?.content, "a\n\nb");

const library: LibraryStory[] = [
    { title:"Type that knows when to stop", slug:"type", excerpt: "Headlines that rest,",
    categoryName: 'Design', categorySlug:"design", authorName: "Jules Berger", tags: [{ name: "typography" }], keyPoints: ["Short headlines read faster."], 
    minutes: 4, viewCount: 40, publishedAt: "2026-11-01"},
     { title:"The case for boring deployment pipelines", slug:"deploys", excerpt: "Pipelines nobody notices",
    categoryName: 'Engineering', categorySlug:"engineering", authorName: "Ada Moss", tags: [{ name: "devops" }], keyPoints: [],  minutes: 8, viewCount: 90,
    publishedAt: "2026-11-05"},
     { title:"A quieter model beside the curser", slug:"model", excerpt: "Small assistants in the margin.",
    categoryName: 'AI', categorySlug:"ai", authorName: "Jules Berger", tags: [{ name: "models" }], keyPoints: [],  minutes: 6, viewCount: 10, 
    publishedAt: "2026-11-01"},
];

const ask = (question: string, extra: Partial<Parameters<typeof librarianReply>[0]> = {}) =>
librarianReply({ question, stories: library, ...extra});


assert.equal(searchStories("deployment", library)[0]?.story.slug, "deploys");
assert.equal(searchStories("deployment pipeline", library)[0]?.story.slug, "deploys");
assert.equal(searchStories("typography", library)[0]?.story.slug, "type");
assert.equal(searchStories("llm", library)[0]?.story.slug, "model");
assert.equal(searchStories("quantum knitting", library).length, 0);
assert.ok(searchStories("deployment", library)[0]?.terms.includes("deployment"));
assert.equal(didYouMean("typography", vocabulary(library)), null);
const sentence = splitByStrength(searchStories("why the case for boring deployment pipelines matters",library, 1));
assert.equal(sentence.top[0]?.story.slug, "deploys");
assert.ok(!sentence.top.some((hit) =>  hit.story.slug === "model"));
assert.equal(searchStories("the case", library)[0]?.story.slug, "deploys");
assert.equal(didYouMean("typography", vocabulary(library)), null);

assert.ok(ask("show me design stories").includes("[Type that knows when to stop](/article/type) - Design - 4 min"));
assert.ok(ask("What is Lumina?").startsWith("Lumina is a clear publication"));
assert.ok(ask("how can i reset my password").includes("/forgot-password"));
assert.ok(ask("can i write for you? i want to pitch").includes("/register"));
assert.ok(ask("Summarize this", { page: library[0]}).includes("**Key points:**\n- Short headlines read faster."));
assert.ok(ask("Stories by Jules Berger").startsWith("Jules Berger has 2 stories"));
assert.ok(ask("something quick").split("\n")[1]?.includes("/article/type"));
assert.ok(ask("what`s popular").split("\n")[1]?.includes("/article/deploys"));
assert.ok(ask("what`s new").split("\n")[1]?.includes("/article/deploys"));
assert.ok(ask("Where should I start?", { prefs: { topics: ["ai"], length: "any"}}).startsWith("Since you like AI"));
assert.ok(ask("quantum knitting").startsWith('I couldn\'t find a story on "quantum knitting'));

assert.ok(ask("more", { history: [{ role: "user", content: "stories by Jules" }, { role: 
"assistant", content: "[X](/article/type)" }] }).includes("/article/model"));
assert.ok(!ask("more", { history: [{ role: "user", content: "stories by Jules" }, { role: 
"assistant", content: "[X](/article/type)" }] }).includes("/article/type"));
assert.ok(librarianReply({ question: "anything", stories: []}).includes("Nothing is published"));
assert.ok(ask("thanks").startsWith("Happy reading"))
assert.ok(ask("hello").startsWith("Hi!"));


const shelf = [
    { id: "a", categoryName: "Design", categorySlug: "design", viewCount: 10, tags: [{ name: "type", slug: "type"}]},
    { id: "b", categoryName: "Design", categorySlug: "design", viewCount: 5, tags: [{ name: "type", slug: "type"}]},
    { id: "c", categoryName: "Engineering", categorySlug: "eng", viewCount: 90, tags: []},
    { id: "d", categoryName: "Design", categorySlug: "design", viewCount: 1, tags: []},
    { id: "e", categoryName: "AI", categorySlug: "ai", viewCount: 2, tags: [{ name: "type", slug: "type"}]},    
];

const forDesign = recommend(shelf, [shelf[0]!], { limit: 3});
assert.deepEqual(forDesign.map((item) => item.story.id), ["b", "d", "e"]);
assert.equal(forDesign[0]?.story.id, "b");
assert.equal(forDesign[0]?.reason, "Because you read Design");
assert.ok(!forDesign.some((item) => item.story.id === "a"));
assert.equal(recommend(shelf, [], { limit: 1} )[0]?.story.id, "c")
assert.equal(recommend(shelf, [], { limit: 1 })[0]?.reason, "Popular with readers");
assert.ok(!recommend(shelf, [], { limit: 2, exclude: ["c"] }).some((item) => item.story.id === "c"));
assert.equal(recommend(shelf, [], { limit: 5, exclude: ["c"]}).length, 5);
assert.ok(recommend(shelf, [], { limit: 3 }).filter((item) => item.story.categorySlug ===
"design").length <= 2);
assert.equal(recommend(shelf, shelf).length, 0);
assert.equal(recommend(shelf,[], { limit: 1, followed: { categorySlugs: ['ai'], authorIds: []}})[0]?.story.id, "e");
assert.equal(recommend(shelf, [], { limit: 1, followed: { categorySlugs: ['ai',], authorIds: [
] } })[0]?.reason, "You follow AI");
assert.equal(recommend([{ ...shelf[3]!, authorId: "w"}, ...shelf.slice(0, 3)], [], { limit: 1, followed: { categorySlugs: [], authorIds: ["w"] } })[0]?.reason, "From a writer you follow")


const body = [
    "The file left the building",
    "For a white, the default architecture was a browser, an account, and a server. it  was easy to sell.",
    "The rented file taught people to wait for a spinner before the sentence came back. Local-first flips that.",
    "Two people edit the same sentence and something has to decide what the sentence is now. That is conflict.",
    "The products that feel calm show the conflict instead of pretending a timestamp is the truth. People choose.",
].join("\n\n");
assert.equal(draftDek(body), "For a white, the default architecture was a browser, an account, and a server.")
assert.deepEqual(draftKeyPoints(body), [
    "For a white, the default architecture was a browser, an account, and a server.",
    "Two people edit the same sentence and something has to decide what the sentence is now.",
    "The products that feel calm show the conflict instead of pretending a timestamp is the truth.",
]);
assert.equal(draftKeyPoints("short").length, 0);
assert.deepEqual(draftKeyPoints("The second reason is ownership. When a bug ships. the person who wrote it fixes it."), [
    "The second reason is ownership. When a bug ships. the person who wrote it fixes it.",
]);
assert.ok(draftDek(`${"word".repeat(80)}end.`).endsWith("…"));
assert.ok(draftDek(`${"word".repeat(80)}end.`).length <= 220);


console.log("logic ok")


