import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { checkPlan, checkPost } from "./checkPlan.ts";
import { screenshot } from "./chrome.ts";
import { slideHtml } from "./slides.ts";
import type { Angle, BrandProfile, ContentPlan, PlannedPost, Problem } from "./types.ts";

export interface BuiltPost {
  dir: string;
  slides: string[];
}

export class PlanProblems extends Error {
  readonly problems: Problem[];
  constructor(problems: Problem[]) {
    super(`The plan isn't ready:\n- ${problems.map((p) => p.message).join("\n- ")}`);
    this.problems = problems;
  }
}

const slug = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "post";

const ANGLE: Record<Angle, string> = { funny: "Funny", educational: "Educational", "brand-story": "Brand Story" };

/** Checks a Content Plan, then writes one hand-over folder per post into outDir. */
export async function buildWeek(plan: ContentPlan, profile: BrandProfile, outDir: string): Promise<BuiltPost[]> {
  const problems = checkPlan(plan, profile);
  if (problems.length) throw new PlanProblems(problems);

  const built: BuiltPost[] = [];
  for (const [i, post] of plan.posts.entries()) {
    const dir = join(outDir, `${i + 1}-${slug(post.day)}-${slug(post.title)}`);
    built.push(await writePost(post, profile, dir));
  }
  return built;
}

/**
 * Remakes one post from the post.json in its folder. The skill rewrites post.json from the
 * original brief plus all feedback first; this never touches the old images except to replace them.
 */
export async function rebuildPost(dir: string, profile: BrandProfile): Promise<BuiltPost> {
  const post = JSON.parse(readFileSync(join(dir, "post.json"), "utf8")) as PlannedPost;
  const num = Number.parseInt(basename(dir), 10) || 1;
  const problems = checkPost(post, num, profile);
  if (problems.length) throw new PlanProblems(problems);
  for (const f of readdirSync(dir)) if (/^slide-\d+\.png$/.test(f)) rmSync(join(dir, f));
  return writePost(post, profile, dir);
}

/** Writes (or rewrites) one post's hand-over folder: slides, caption, notes and the post's plan. */
export async function writePost(post: PlannedPost, profile: BrandProfile, dir: string): Promise<BuiltPost> {
  mkdirSync(dir, { recursive: true });
  const slides = await Promise.all(
    post.slides.map(async (_, s) => {
      const png = join(dir, `slide-${s + 1}.png`);
      await screenshot(slideHtml(post, s, profile), png);
      return png;
    }),
  );
  writeFileSync(join(dir, "caption.txt"), `${post.caption.trim()}\n\n${post.hashtags.join(" ")}\n`);
  writeFileSync(join(dir, "notes.md"), notes(post));
  writeFileSync(join(dir, "post.json"), JSON.stringify(post, null, 2) + "\n");
  return { dir, slides };
}

function notes(post: PlannedPost): string {
  const list = (items: string[] | undefined, empty: string) =>
    items?.length ? items.map((x) => `- ${x}`).join("\n") : empty;
  return `# ${post.title}

Post on: ${post.day}
Topic: ${post.topic === "product" ? "Product Post" : "Adjacent Topic"}
Angle: ${ANGLE[post.angle]}
Format: ${post.format}

## Brief

${post.brief}

## Sources

${list(post.sources, "None (this post uses only Brand Profile facts or original humour).")}

## Feedback so far

${list(post.feedback, "None yet.")}
`;
}
