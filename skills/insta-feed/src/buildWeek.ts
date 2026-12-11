import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join } from "node:path";
import { checkPlan } from "./checkPlan.ts";
import { screenshot } from "./chrome.ts";
import {
  assetsFolder,
  brandFolderOfPost,
  postFile,
  postFolderName,
  postNumberOf,
  weekFile,
  weekFolder,
} from "./paths.ts";
import { type Assets, slideHtml } from "./slides.ts";
import type { BrandProfile, ContentPlan, PlannedPost, Problem } from "./types.ts";
import { ANGLE_NAME, TOPIC_NAME } from "./vocab.ts";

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

/**
 * Checks a Content Plan, then draws it into the Brand's folder as week-of-<date>/, one hand-over
 * folder per post. Building the same week again replaces the posts from last time.
 */
export async function buildWeek(plan: ContentPlan, profile: BrandProfile, brandDir: string): Promise<BuiltPost[]> {
  const assets = checkAndLoad(plan, profile, brandDir);

  const weekDir = weekFolder(brandDir, plan.weekOf);
  if (existsSync(weekDir)) for (const old of postFolders(weekDir)) rmSync(old, { recursive: true, force: true });
  mkdirSync(weekDir, { recursive: true });
  writeFileSync(weekFile(weekDir), JSON.stringify({ brand: plan.brand, weekOf: plan.weekOf }, null, 2) + "\n");

  const built: BuiltPost[] = [];
  for (const [i, post] of plan.posts.entries()) {
    built.push(await writePost(post, profile, join(weekDir, postFolderName(i + 1, post)), assets));
  }
  return built;
}

/**
 * Remakes one post from the post.json in its folder, after the skill has rewritten it from the
 * post's idea plus all feedback. The whole week is checked again, so a remake can't break it.
 */
export async function rebuildPost(postDir: string, profile: BrandProfile): Promise<BuiltPost> {
  const weekDir = dirname(postDir);
  const { brand, weekOf } = JSON.parse(readFileSync(weekFile(weekDir), "utf8")) as Pick<ContentPlan, "brand" | "weekOf">;
  const folders = postFolders(weekDir);
  const posts = folders.map((dir) => JSON.parse(readFileSync(postFile(dir), "utf8")) as PlannedPost);
  const plan: ContentPlan = { brand, weekOf, posts };

  const assets = checkAndLoad(plan, profile, brandFolderOfPost(postDir));
  const index = folders.indexOf(postDir.replace(/\/+$/, ""));
  if (index < 0) throw new Error(`${postDir} isn't a post folder in ${weekDir}.`);
  return writePost(posts[index]!, profile, folders[index]!, assets);
}

/** The week's post folders (those holding a post.json), in post order. */
function postFolders(weekDir: string): string[] {
  return readdirSync(weekDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(postFile(join(weekDir, entry.name))))
    .map((entry) => join(weekDir, entry.name))
    .sort((a, b) => postNumberOf(basename(a)) - postNumberOf(basename(b)));
}

/** Runs every rule, confirms the logo and photos exist, and loads them. Throws PlanProblems. */
function checkAndLoad(plan: ContentPlan, profile: BrandProfile, brandDir: string): Assets {
  const problems = checkPlan(plan, profile);
  if (problems.length) throw new PlanProblems(problems);

  const dir = assetsFolder(brandDir);
  const assets: Assets = new Map();
  const missing: Problem[] = [];
  const load = (name: string, problem: Problem) => {
    const file = join(dir, name);
    if (!existsSync(file)) return missing.push(problem);
    const type = extname(name).toLowerCase() === ".png" ? "png" : extname(name).toLowerCase() === ".webp" ? "webp" : "jpeg";
    assets.set(name, `data:image/${type};base64,${readFileSync(file).toString("base64")}`);
  };

  if (profile.logo) load(profile.logo, { message: `The Brand Profile logo "${profile.logo}" isn't in the assets folder.` });
  plan.posts.forEach((post, i) =>
    post.slides.forEach((slide, s) => {
      if (slide.photo) {
        load(slide.photo, {
          post: i + 1,
          message: `Post ${i + 1}, slide ${s + 1} uses photo "${slide.photo}", which isn't in the assets folder.`,
        });
      }
    }),
  );
  if (missing.length) throw new PlanProblems(missing);
  return assets;
}

/** Writes (or rewrites) one post's hand-over folder: slides, caption, notes and the post's plan. */
async function writePost(post: PlannedPost, profile: BrandProfile, dir: string, assets: Assets): Promise<BuiltPost> {
  mkdirSync(dir, { recursive: true });
  for (const f of readdirSync(dir)) if (/^slide-\d+\.png$/.test(f)) rmSync(join(dir, f));
  const slides = await Promise.all(
    post.slides.map(async (_, s) => {
      const png = join(dir, `slide-${s + 1}.png`);
      await screenshot(slideHtml(post, s, profile, assets), png);
      return png;
    }),
  );
  writeFileSync(join(dir, "caption.txt"), `${post.caption.trim()}\n\n${post.hashtags.join(" ")}\n`);
  writeFileSync(join(dir, "notes.md"), notes(post));
  writeFileSync(postFile(dir), JSON.stringify(post, null, 2) + "\n");
  return { dir, slides };
}

function notes(post: PlannedPost): string {
  const list = (items: string[] | undefined, empty: string) =>
    items?.length ? items.map((x) => `- ${x}`).join("\n") : empty;
  return `# ${post.title}

Post on: ${post.day}
Topic: ${TOPIC_NAME[post.topic]}
Angle: ${ANGLE_NAME[post.angle]}
Format: ${post.format}

## Idea

${post.idea}

## Sources

${list(post.sources, "None (this post uses only Brand Profile facts or original humour).")}

## Feedback so far

${list(post.feedback, "None yet.")}
`;
}
