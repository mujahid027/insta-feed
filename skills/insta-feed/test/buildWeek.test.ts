import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildWeek, rebuildPost } from "../src/buildWeek.ts";
import { brand, goodPlan } from "./fixtures.ts";

/** A fresh Brand folder, as the skill keeps one per Brand. */
const brandDir = () => mkdtempSync(join(tmpdir(), "insta-feed-"));
const weekDir = (dir: string) => join(dir, "week-of-2026-12-14");

// A real 1×1 PNG, standing in for a logo or product photo.
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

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

test("a good plan becomes one hand-over folder per post, ready to post", { timeout: 120_000 }, async () => {
  const dir = brandDir();
  const built = await buildWeek(goodPlan(), brand(), dir);

  assert.deepEqual(readdirSync(weekDir(dir)).sort(), [
    "1-mon-the-3am-pillow-flip",
    "2-tue-why-you-wake-up-stiff",
    "3-wed-how-we-started",
    "4-thu-room-temperature",
    "5-fri-alarm-snooze",
    "week.json",
  ]);

  const carousel = join(weekDir(dir), "2-tue-why-you-wake-up-stiff");
  assert.deepEqual(readdirSync(carousel).sort(), [
    "caption.txt",
    "notes.md",
    "post.json",
    "slide-1.png",
    "slide-2.png",
    "slide-3.png",
    "slide-4.png",
  ]);
  assert.equal(
    readFileSync(join(carousel, "caption.txt"), "utf8"),
    "Save this for tonight.\n\n#backpain #sleeptips #morningroutine\n",
  );
  const notes = readFileSync(join(carousel, "notes.md"), "utf8");
  assert.match(notes, /Post on: Tue/);
  assert.match(notes, /https:\/\/example\.org\/sleep-posture/);

  assert.equal(built.length, 5);
  for (const post of built) {
    for (const slide of post.slides) assert.deepEqual(pngSize(slide), { width: 1080, height: 1350 });
  }
});

test("building a week again replaces the old posts instead of leaving them behind", { timeout: 120_000 }, async () => {
  const dir = brandDir();
  await buildWeek(goodPlan(), brand(), dir);
  const plan = goodPlan();
  plan.posts[0]!.title = "Cold side of the pillow";
  await buildWeek(plan, brand(), dir);

  const folders = readdirSync(weekDir(dir)).filter((f) => f !== "week.json");
  assert.ok(folders.includes("1-mon-cold-side-of-the-pillow"));
  assert.ok(!folders.includes("1-mon-the-3am-pillow-flip"));
  assert.equal(folders.length, 5);
});

test("a remade post is redrawn from its post.json, with old slides cleared and feedback noted", { timeout: 120_000 }, async () => {
  const dir = brandDir();
  await buildWeek(goodPlan(), brand(), dir);
  const postDir = join(weekDir(dir), "2-tue-why-you-wake-up-stiff");

  const post = JSON.parse(readFileSync(join(postDir, "post.json"), "utf8"));
  post.slides.push({ text: "A fifth slide." });
  post.feedback = ["Add one more tip"];
  writeFileSync(join(postDir, "post.json"), JSON.stringify(post));
  assert.equal((await rebuildPost(postDir, brand())).slides.length, 5);

  post.slides.pop();
  post.feedback.push("Make it less salesy", "Slide 3 is boring");
  writeFileSync(join(postDir, "post.json"), JSON.stringify(post));
  const rebuilt = await rebuildPost(postDir, brand());
  assert.equal(rebuilt.slides.length, 4);
  assert.ok(!readdirSync(postDir).includes("slide-5.png"));
  assert.match(readFileSync(join(postDir, "notes.md"), "utf8"), /- Add one more tip\n- Make it less salesy\n- Slide 3 is boring/);
});

test("a remake is checked against the rest of the week", { timeout: 120_000 }, async () => {
  const dir = brandDir();
  await buildWeek(goodPlan(), brand(), dir);
  const postDir = join(weekDir(dir), "2-tue-why-you-wake-up-stiff");
  const post = JSON.parse(readFileSync(join(postDir, "post.json"), "utf8"));
  post.format = "illustrated-scene";
  post.slides = [post.slides[0]];
  writeFileSync(join(postDir, "post.json"), JSON.stringify(post));
  await assert.rejects(rebuildPost(postDir, brand()), /Post 2 uses the same Format as the day before/);
});

test("a logo and product photo from the Brand's assets folder are used", { timeout: 120_000 }, async () => {
  const dir = brandDir();
  mkdirSync(join(dir, "assets"));
  writeFileSync(join(dir, "assets", "logo.png"), TINY_PNG);
  writeFileSync(join(dir, "assets", "mattress.png"), TINY_PNG);
  const plan = goodPlan();
  plan.posts[0]!.slides[0] = { text: "Meet the Cloud.", photo: "mattress.png" };

  const built = await buildWeek(plan, brand({ logo: "logo.png" }), dir);
  assert.deepEqual(pngSize(built[0]!.slides[0]!), { width: 1080, height: 1350 });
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
