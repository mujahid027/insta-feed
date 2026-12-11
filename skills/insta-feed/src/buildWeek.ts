import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { checkPlan, checkSinglePost } from "./checkPlan.ts";
import { InstaFeedError } from "./errors.ts";
import { screenshot } from "./chrome.ts";
import {
  assetsFolder,
  brandFolderOfWeek,
  captionsFile,
  imageName,
  postFile,
  postNumberOfImage,
  resetWorkFolder,
  savedPostNumbers,
  weekFile,
  weekFolder,
} from "./paths.ts";
import { type Assets, slideHtml } from "./slides.ts";
import type { BrandProfile, ContentPlan, PlannedPost, Problem } from "./types.ts";
import { ANGLE_NAME, DEFAULT_LOOK, LOOK_OPTIONS, TOPIC_NAME } from "./vocab.ts";

export interface BuiltPost {
  postNumber: number;
  /** The post's images, in slide order. */
  images: string[];
}

export class PlanProblems extends InstaFeedError {
  readonly problems: Problem[];
  constructor(problems: Problem[]) {
    super(`The plan isn't ready:\n- ${problems.map((p) => p.message).join("\n- ")}`);
    this.problems = problems;
  }
}

/**
 * Checks a Content Plan, then draws it into the Brand's folder as week-of-<date>/: every image in
 * one folder in posting order, plus captions.md. Building the same week again replaces it.
 */
export async function buildWeek(plan: ContentPlan, profile: BrandProfile, brandDir: string): Promise<BuiltPost[]> {
  const assets = checkAndLoad(plan, profile, brandDir);

  const weekDir = weekFolder(brandDir, plan.weekOf);
  mkdirSync(weekDir, { recursive: true });
  removeImages(weekDir, () => true);
  resetWorkFolder(weekDir);
  writeFileSync(weekFile(weekDir), JSON.stringify({ brand: plan.brand, weekOf: plan.weekOf }, null, 2) + "\n");

  const built: BuiltPost[] = [];
  for (const [i, post] of plan.posts.entries()) {
    writeFileSync(postFile(weekDir, i + 1), JSON.stringify(post, null, 2) + "\n");
    built.push(await drawPost(post, i + 1, profile, weekDir, assets));
  }
  writeCaptions(plan, profile, weekDir);
  return built;
}

/**
 * Remakes one post from its saved plan (.week/post-<n>.json), after the skill has rewritten it from
 * the post's idea plus all feedback. The whole week is checked again, so a remake can't break it.
 */
export async function rebuildPost(weekDir: string, postNumber: number, profile: BrandProfile): Promise<BuiltPost> {
  if (!existsSync(weekFile(weekDir))) throw new InstaFeedError(`${weekDir} isn't a week folder made by insta-feed.`);
  const { brand, weekOf } = JSON.parse(readFileSync(weekFile(weekDir), "utf8")) as Pick<ContentPlan, "brand" | "weekOf">;
  const numbers = savedPostNumbers(weekDir);
  if (!numbers.includes(postNumber)) throw new InstaFeedError(`There is no post ${postNumber} in this week; it has posts ${numbers.join(", ")}.`);
  const posts = numbers.map((n) => JSON.parse(readFileSync(postFile(weekDir, n), "utf8")) as PlannedPost);
  const plan: ContentPlan = { brand, weekOf, posts };

  const assets = checkAndLoad(plan, profile, brandFolderOfWeek(weekDir));
  removeImages(weekDir, (n) => n === postNumber);
  const built = await drawPost(posts[numbers.indexOf(postNumber)]!, postNumber, profile, weekDir, assets);
  writeCaptions(plan, profile, weekDir);
  return built;
}

function removeImages(weekDir: string, ofPost: (postNumber: number) => boolean) {
  for (const f of readdirSync(weekDir)) {
    const n = postNumberOfImage(f);
    if (n !== undefined && ofPost(n)) rmSync(join(weekDir, f));
  }
}

export interface LookSamples {
  /** One image per look style, in LOOK_OPTIONS order. */
  images: string[];
  /** All of them side by side, labelled, for the Operator to compare. */
  compare: string;
}

/**
 * Draws one sample post (usually an illustrated-scene about the Brand) in every look style, keeping
 * the Brand's other look settings, into <brand folder>/look-samples/.
 */
export async function drawLookSamples(post: PlannedPost, profile: BrandProfile, brandDir: string): Promise<LookSamples> {
  const problems = checkSinglePost(post, profile);
  if (problems.length) throw new PlanProblems(problems);
  const assets = loadAssets([post], profile, brandDir);

  const dir = join(brandDir, "look-samples");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const base = { ...DEFAULT_LOOK, ...profile.look };
  const styles = LOOK_OPTIONS.style;
  const images = await Promise.all(
    styles.map(async (style, i) => {
      const png = join(dir, `${i + 1}-${style}.png`);
      await screenshot(slideHtml(post, 0, { ...profile, look: { ...base, style } }, assets), png);
      return png;
    }),
  );

  const tiles = images
    .map((png, i) => `<figure><figcaption>${i + 1} · ${styles[i]}</figcaption>
      <img src="data:image/png;base64,${readFileSync(png).toString("base64")}"></figure>`)
    .join("");
  const width = 40 + styles.length * 580;
  const compare = join(dir, "compare.png");
  await screenshot(
    `<!DOCTYPE html><html><body style="margin:0;padding:20px;background:#111;display:flex;gap:40px;width:${width}px">
     <style>figure{margin:0;width:540px}figcaption{font:600 30px/1 "Avenir Next",Arial,sans-serif;color:#fff;padding:6px 0 18px}img{width:540px;display:block}</style>
     ${tiles}</body></html>`,
    compare,
    { width, height: 780 },
  );
  return { images, compare };
}

/** Runs every rule, confirms the logo and photos exist, and loads them. Throws PlanProblems. */
function checkAndLoad(plan: ContentPlan, profile: BrandProfile, brandDir: string): Assets {
  const problems = checkPlan(plan, profile);
  if (problems.length) throw new PlanProblems(problems);
  return loadAssets(plan.posts, profile, brandDir);
}

/** Loads the logo and every photo the posts use from the assets folder. Throws PlanProblems if any is missing. */
function loadAssets(posts: PlannedPost[], profile: BrandProfile, brandDir: string): Assets {
  const dir = assetsFolder(brandDir);
  const assets: Assets = new Map();
  const missing: Problem[] = [];
  const load = (name: string, problem: Problem) => {
    const file = join(dir, name);
    if (!existsSync(file)) return missing.push(problem);
    const ext = extname(name).toLowerCase();
    const type = ext === ".png" ? "png" : ext === ".webp" ? "webp" : "jpeg";
    assets.set(name, `data:image/${type};base64,${readFileSync(file).toString("base64")}`);
  };

  if (profile.logo) load(profile.logo, { message: `The Brand Profile logo "${profile.logo}" isn't in the assets folder.` });
  posts.forEach((post, i) =>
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

async function drawPost(
  post: PlannedPost,
  postNumber: number,
  profile: BrandProfile,
  weekDir: string,
  assets: Assets,
): Promise<BuiltPost> {
  const images = await Promise.all(
    post.slides.map(async (_, s) => {
      const png = join(weekDir, imageName(postNumber, post, s + 1));
      await screenshot(slideHtml(post, s, profile, assets), png);
      return png;
    }),
  );
  return { postNumber, images };
}

function writeCaptions(plan: ContentPlan, profile: BrandProfile, weekDir: string) {
  const list = (items: string[] | undefined, empty: string) =>
    items?.length ? items.map((x) => `- ${x}`).join("\n") : empty;
  const sections = plan.posts.map((post, i) => {
    const n = i + 1;
    const first = imageName(n, post, 1);
    const images = post.slides.length === 1 ? first : `${first} to ${imageName(n, post, post.slides.length)}`;
    return `## ${n} · ${post.day} · ${post.title}

Images: ${images}
${ANGLE_NAME[post.angle]} · ${TOPIC_NAME[post.topic]} · ${post.format}

\`\`\`
${post.caption.trim()}

${post.hashtags.join(" ")}
\`\`\`

Idea: ${post.idea}

Sources:
${list(post.sources, "None (Brand Profile facts or original humour only).")}

Feedback so far:
${list(post.feedback, "None yet.")}
`;
  });
  writeFileSync(
    captionsFile(weekDir),
    `# ${profile.name} · week of ${plan.weekOf}

Post them in this order. Each caption is ready to copy.

${sections.join("\n")}`,
  );
}
