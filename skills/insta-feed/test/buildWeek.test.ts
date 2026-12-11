import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildWeek, drawLookSamples, rebuildPost } from "../src/buildWeek.ts";
import { brand, goodPlan } from "./fixtures.ts";
import type { PlannedPost } from "../src/types.ts";

/** A fresh Brand folder, as the skill keeps one per Brand. */
const brandDir = () => mkdtempSync(join(tmpdir(), "insta-feed-"));
const weekDir = (dir: string) => join(dir, "week-of-2026-12-14");

// A real 1×1 PNG, standing in for a logo or product photo.
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

/** What the Operator sees in a folder: hidden working files left out. */
const visible = (dir: string) => readdirSync(dir).filter((f) => !f.startsWith(".")).sort();
const readPost = (dir: string, n: number): PlannedPost =>
  JSON.parse(readFileSync(join(weekDir(dir), ".week", `post-${n}.json`), "utf8"));
const savePost = (dir: string, n: number, post: PlannedPost) =>
  writeFileSync(join(weekDir(dir), ".week", `post-${n}.json`), JSON.stringify(post));

const pngSize = (file: string) => {
  const b = readFileSync(file);
  assert.equal(b.subarray(1, 4).toString(), "PNG", `${file} is not a PNG`);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
};

test("a plan that breaks the rules is refused, and nothing is drawn", async () => {
  const plan = goodPlan();
  plan.posts.pop();
  const dir = brandDir();
  await assert.rejects(buildWeek(plan, brand(), dir), /The week has 4 posts; it needs 5\./);
  assert.deepEqual(readdirSync(dir), []);
});

test("a good plan puts the whole week's images in one folder, in posting order, with every caption in one file", { timeout: 120_000 }, async () => {
  const dir = brandDir();
  const built = await buildWeek(goodPlan(), brand(), dir);

  assert.deepEqual(visible(weekDir(dir)), [
    "1-mon-1.png",
    "2-tue-1.png",
    "2-tue-2.png",
    "2-tue-3.png",
    "2-tue-4.png",
    "3-wed-1.png",
    "4-thu-1.png",
    "5-fri-1.png",
    "captions.md",
  ]);

  const captions = readFileSync(join(weekDir(dir), "captions.md"), "utf8");
  assert.match(captions, /## 2 · Tue · Why you wake up stiff\n/);
  assert.match(captions, /Images: 2-tue-1\.png to 2-tue-4\.png/);
  assert.match(captions, /```\nSave this for tonight\.\n\n#backpain #sleeptips #morningroutine\n```/);
  assert.match(captions, /https:\/\/example\.org\/sleep-posture/);
  assert.ok(captions.indexOf("## 1 · Mon") < captions.indexOf("## 5 · Fri"));

  assert.equal(built.length, 5);
  for (const post of built) {
    for (const image of post.images) assert.deepEqual(pngSize(image), { width: 1080, height: 1350 });
  }
});

test("building a week again replaces the old images instead of leaving them behind", { timeout: 120_000 }, async () => {
  const dir = brandDir();
  await buildWeek(goodPlan(), brand(), dir);
  const plan = goodPlan();
  plan.posts[1]!.slides.pop();
  plan.posts[1]!.slides.push({ text: "A different last slide." });
  plan.posts[4]!.day = "Sat";
  await buildWeek(plan, brand(), dir);

  const images = visible(weekDir(dir)).filter((f) => f.endsWith(".png"));
  assert.ok(images.includes("5-sat-1.png"));
  assert.ok(!images.includes("5-fri-1.png"));
  assert.equal(images.length, 8);
});

test("a remade post is redrawn from its saved plan, its old images cleared and feedback noted", { timeout: 120_000 }, async () => {
  const dir = brandDir();
  await buildWeek(goodPlan(), brand(), dir);

  const post = readPost(dir, 2);
  post.slides.push({ text: "A fifth slide." });
  post.feedback = ["Add one more tip"];
  savePost(dir, 2, post);
  assert.equal((await rebuildPost(weekDir(dir), 2, brand())).images.length, 5);
  assert.ok(visible(weekDir(dir)).includes("2-tue-5.png"));

  post.slides.pop();
  post.feedback.push("Make it less salesy", "Slide 3 is boring");
  savePost(dir, 2, post);
  const rebuilt = await rebuildPost(weekDir(dir), 2, brand());
  assert.equal(rebuilt.images.length, 4);
  assert.ok(!visible(weekDir(dir)).includes("2-tue-5.png"));
  assert.ok(visible(weekDir(dir)).includes("1-mon-1.png"), "other posts are untouched");
  assert.match(
    readFileSync(join(weekDir(dir), "captions.md"), "utf8"),
    /- Add one more tip\n- Make it less salesy\n- Slide 3 is boring/,
  );
});

test("a remake is checked against the rest of the week", { timeout: 120_000 }, async () => {
  const dir = brandDir();
  await buildWeek(goodPlan(), brand(), dir);
  const post = readPost(dir, 2);
  post.format = "illustrated-scene";
  post.slides = [post.slides[0]!];
  savePost(dir, 2, post);
  await assert.rejects(rebuildPost(weekDir(dir), 2, brand()), /Post 2 uses the same Format as the day before/);
});

test("a logo and product photo from the Brand's assets folder are used", { timeout: 120_000 }, async () => {
  const dir = brandDir();
  mkdirSync(join(dir, "assets"));
  writeFileSync(join(dir, "assets", "logo.png"), TINY_PNG);
  writeFileSync(join(dir, "assets", "mattress.png"), TINY_PNG);
  const plan = goodPlan();
  plan.posts[0]!.slides[0] = { text: "Meet the Cloud.", photo: "mattress.png" };

  const built = await buildWeek(plan, brand({ logo: "logo.png" }), dir);
  assert.deepEqual(pngSize(built[0]!.images[0]!), { width: 1080, height: 1350 });
});

test("a photo or logo that isn't in the assets folder is refused before drawing", async () => {
  const dir = brandDir();
  const plan = goodPlan();
  plan.posts[0]!.slides[0] = { text: "Meet the Cloud.", photo: "missing.png" };
  await assert.rejects(
    buildWeek(plan, brand({ logo: "logo.png" }), dir),
    (e: Error) =>
      e.message.includes('The Brand Profile logo "logo.png" isn\'t in the assets folder.') &&
      e.message.includes('Post 1, slide 1 uses photo "missing.png", which isn\'t in the assets folder.'),
  );
  assert.ok(!existsSync(weekDir(dir)));

});

test("look samples draw one sample post in every style, side by side, for the Operator to pick", { timeout: 120_000 }, async () => {
  const dir = brandDir();
  const sample = goodPlan().posts[0]!;
  const result = await drawLookSamples(sample, brand(), dir);
  assert.deepEqual(visible(join(dir, "look-samples")), [
    "1-clean-flat.png",
    "2-soft-3d.png",
    "3-hand-drawn.png",
    "4-bold-type.png",
    "compare.png",
  ]);
  for (const image of result.images) assert.deepEqual(pngSize(image), { width: 1080, height: 1350 });
  assert.ok(pngSize(result.compare).width > 1080 * 2, "compare.png shows the looks side by side");
});
