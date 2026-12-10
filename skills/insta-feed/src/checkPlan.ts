import type { BrandProfile, ContentPlan, Format, PlannedPost, Problem } from "./types.ts";

const MAX_WORDS = 15;
const STORY_LINES = 5;
const SLIDES: Record<Format, [min: number, max: number]> = {
  carousel: [4, 7],
  "illustrated-scene": [1, 1],
  "text-story": [1, 1],
  "quote-card": [1, 1],
};

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);

/** Every rule a Content Plan must meet before it is built. An empty list means it is ready. */
export function checkPlan(plan: ContentPlan, profile: BrandProfile): Problem[] {
  const problems: Problem[] = [];
  const want = profile.postsPerWeek ?? 5;
  const n = plan.posts.length;
  if (n !== want) problems.push({ message: `The week has ${n} posts; it needs ${want}.` });

  const wantProduct = Math.max(1, Math.round(n / 5));
  const product = plan.posts.filter((p) => p.topic === "product").length;
  if (n > 0 && product !== wantProduct) {
    problems.push({ message: `The week has ${product} Product Posts; it needs ${wantProduct}.` });
  }

  plan.posts.forEach((post, i) => {
    if (i > 0 && plan.posts[i - 1]!.format === post.format) {
      problems.push({
        post: i + 1,
        message: `Post ${i + 1} uses the same Format as the day before (${post.format}).`,
      });
    }
    problems.push(...checkPost(post, i + 1, profile));
  });
  return problems;
}

/** The rules for one post on its own. Also used when a single post is remade. */
export function checkPost(post: PlannedPost, num: number, profile: BrandProfile): Problem[] {
  const problems: Problem[] = [];
  const say = (rest: string) => problems.push({ post: num, message: `Post ${num}${rest}` });

  if (!profile.angleMix[post.angle]) {
    say(` uses the ${post.angle} Angle, which this Brand has switched off.`);
  }

  const [min, max] = SLIDES[post.format];
  const count = post.slides.length;
  if (count < min || count > max) {
    const need = min === max ? `${min}` : `${min} to ${max}`;
    say(` is a ${post.format} with ${count} slides; it needs ${need}.`);
  }

  post.slides.forEach((slide, s) => {
    const chunks = post.format === "text-story" ? lines(slide.text) : [slide.text];
    if (post.format === "text-story" && chunks.length !== STORY_LINES) {
      say(` is a text-story with ${chunks.length} lines; it needs ${STORY_LINES}.`);
    }
    if (slide.art !== undefined) {
      const art = slide.art.trim();
      if (!/^<svg[\s>][\s\S]*<\/svg>$/i.test(art)) {
        say(`, slide ${s + 1} art must be a single inline <svg> drawn in code.`);
      } else if (/<script|<foreignObject|\son\w+\s*=|(?:href|src)\s*=\s*["']?\s*(?:https?:|\/\/|data:|javascript:|file:)|url\(\s*["']?\s*(?:https?:|\/\/|data:|file:)/i.test(art)) {
        say(`, slide ${s + 1} art must not contain scripts, event handlers or outside links.`);
      }
    }
    for (const chunk of chunks) {
      const w = words(chunk);
      if (w > MAX_WORDS) {
        say(`, slide ${s + 1} has ${w} words; keep it to ${MAX_WORDS} and move the rest to the caption.`);
      }
    }
  });

  if (!post.caption.trim()) say(" has no caption.");

  const tags = post.hashtags.length;
  if (tags < 1 || tags > 3) say(` has ${tags} hashtags; it needs 1 to 3.`);
  for (const tag of post.hashtags) {
    if (!/^#[\p{L}\p{N}_]+$/u.test(tag)) {
      say(` has a broken hashtag "${tag}"; write it as #word with no spaces.`);
    }
  }

  if (post.angle === "educational" && post.sources.length === 0) {
    say(" is Educational but lists no sources.");
  }

  return problems;
}
