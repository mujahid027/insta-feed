import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildWeek, rebuildPost } from "../src/buildWeek.ts";
import { brand, goodPlan } from "./fixtures.ts";

const tempDir = () => mkdtempSync(join(tmpdir(), "insta-feed-"));

test("a plan that breaks the rules is refused, and nothing is drawn", async () => {
  const plan = goodPlan();
  plan.posts.pop();
  const out = tempDir();
  await assert.rejects(buildWeek(plan, brand(), out), /The week has 4 posts; it needs 5\./);
  assert.deepEqual(readdirSync(out), []);
});

const pngSize = (file: string) => {
  const b = readFileSync(file);
  assert.equal(b.subarray(1, 4).toString(), "PNG", `${file} is not a PNG`);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
};

test("a good plan becomes one hand-over folder per post, ready to post", { timeout: 120_000 }, async () => {
  const out = tempDir();
  const built = await buildWeek(goodPlan(), brand(), out);

  assert.deepEqual(readdirSync(out).sort(), [
    "1-mon-the-3am-pillow-flip",
    "2-tue-why-you-wake-up-stiff",
    "3-wed-how-we-started",
    "4-thu-room-temperature",
    "5-fri-alarm-snooze",
  ]);

  const carousel = join(out, "2-tue-why-you-wake-up-stiff");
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

test("a remade post is redrawn from its post.json, with old slides cleared and feedback noted", { timeout: 120_000 }, async () => {
  const out = tempDir();
  await buildWeek(goodPlan(), brand(), out);
  const dir = join(out, "2-tue-why-you-wake-up-stiff");

  const post = JSON.parse(readFileSync(join(dir, "post.json"), "utf8"));
  post.slides.push({ text: "A fifth slide." });
  post.feedback = ["Add one more tip"];
  writeFileSync(join(dir, "post.json"), JSON.stringify(post));
  assert.equal((await rebuildPost(dir, brand())).slides.length, 5);

  post.slides.pop();
  post.feedback.push("Make it less salesy", "Slide 3 is boring");
  writeFileSync(join(dir, "post.json"), JSON.stringify(post));
  const rebuilt = await rebuildPost(dir, brand());
  assert.equal(rebuilt.slides.length, 4);
  assert.ok(!readdirSync(dir).includes("slide-5.png"));
  assert.match(readFileSync(join(dir, "notes.md"), "utf8"), /- Add one more tip\n- Make it less salesy\n- Slide 3 is boring/);
});

test("a remade post that breaks the rules is refused", async () => {
  const out = tempDir();
  const dir = join(out, "1-mon-x");
  const bad = { ...goodPlan().posts[0]!, hashtags: [] };
  mkdirSync(dir);
  writeFileSync(join(dir, "post.json"), JSON.stringify(bad));
  await assert.rejects(rebuildPost(dir, brand()), /has 0 hashtags/);
});
