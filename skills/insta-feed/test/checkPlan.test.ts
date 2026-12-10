import { test } from "node:test";
import assert from "node:assert/strict";
import { checkPlan } from "../src/checkPlan.ts";
import { brand, goodPlan } from "./fixtures.ts";

const messages = (plan = goodPlan(), profile = brand()) =>
  checkPlan(plan, profile).map((p) => p.message);

test("a well-formed Content Plan has no problems", () => {
  assert.deepEqual(checkPlan(goodPlan(), brand()), []);
});

test("a Content Plan must have 5 posts unless the Brand Profile says otherwise", () => {
  const short = goodPlan();
  short.posts.pop();
  assert.deepEqual(messages(short), ["The week has 4 posts; it needs 5."]);
  assert.deepEqual(messages(short, brand({ postsPerWeek: 4 })), []);
});

test("about 1 post in 5 is a Product Post; the rest are Adjacent Topics", () => {
  const allAdjacent = goodPlan();
  allAdjacent.posts[2]!.topic = "adjacent";
  assert.deepEqual(messages(allAdjacent), ["The week has 0 Product Posts; it needs 1."]);

  const salesy = goodPlan();
  salesy.posts[0]!.topic = "product";
  assert.deepEqual(messages(salesy), ["The week has 2 Product Posts; it needs 1."]);
});

test("no two days in a row use the same Format", () => {
  const samey = goodPlan();
  samey.posts[1] = { ...samey.posts[0]!, day: "Tue" };
  assert.deepEqual(messages(samey), ["Post 2 uses the same Format as the day before (illustrated-scene)."]);
});

test("an Angle the Brand has switched off is not used", () => {
  const serious = brand({ angleMix: { educational: 3, "brand-story": 1 } });
  assert.deepEqual(messages(goodPlan(), serious), [
    "Post 1 uses the funny Angle, which this Brand has switched off.",
    "Post 5 uses the funny Angle, which this Brand has switched off.",
  ]);
});

test("each Format has its own slide count", () => {
  const plan = goodPlan();
  plan.posts[1]!.slides = plan.posts[1]!.slides.slice(0, 3);
  plan.posts[3]!.slides.push({ text: "Extra." });
  assert.deepEqual(messages(plan), [
    "Post 2 is a carousel with 3 slides; it needs 4 to 7.",
    "Post 4 is a quote-card with 2 slides; it needs 1.",
  ]);
});

test("a text-story is exactly 5 lines", () => {
  const plan = goodPlan();
  plan.posts[2]!.slides[0]!.text = "One.\nTwo.\nThree.";
  assert.deepEqual(messages(plan), ["Post 3 is a text-story with 3 lines; it needs 5."]);
});

test("slide text stays short: at most 15 words a slide, or a line in a text-story", () => {
  const plan = goodPlan();
  plan.posts[0]!.slides[0]!.text =
    "This sentence is far too long for a slide because people scroll fast and will never read it all.";
  assert.deepEqual(messages(plan), ["Post 1, slide 1 has 19 words; keep it to 15 and move the rest to the caption."]);
});

test("a post has 1 to 3 hashtags, each a single #word", () => {
  const plan = goodPlan();
  plan.posts[0]!.hashtags = [];
  plan.posts[1]!.hashtags = ["#a", "#b", "#c", "#d"];
  plan.posts[3]!.hashtags = ["sleep tips"];
  assert.deepEqual(messages(plan), [
    "Post 1 has 0 hashtags; it needs 1 to 3.",
    "Post 2 has 4 hashtags; it needs 1 to 3.",
    'Post 4 has a broken hashtag "sleep tips"; write it as #word with no spaces.',
  ]);
});

test("an Educational post lists the research it is based on", () => {
  const plan = goodPlan();
  plan.posts[3]!.sources = [];
  assert.deepEqual(messages(plan), ["Post 4 is Educational but lists no sources."]);
});

test("every post has a caption", () => {
  const plan = goodPlan();
  plan.posts[4]!.caption = "  ";
  assert.deepEqual(messages(plan), ["Post 5 has no caption."]);
});

test("an illustration is one inline <svg> with no scripts or outside links", () => {
  const plan = goodPlan();
  plan.posts[0]!.slides[0]!.art = "<img src='x.png'>";
  plan.posts[1]!.slides[0]!.art = '<svg><script>alert(1)</script></svg>';
  plan.posts[1]!.slides[2]!.art = '<svg><image href="https://example.com/a.png"/></svg>';
  assert.deepEqual(messages(plan), [
    "Post 1, slide 1 art must be a single inline <svg> drawn in code.",
    "Post 2, slide 1 art must not contain scripts, event handlers or outside links.",
    "Post 2, slide 3 art must not contain scripts, event handlers or outside links.",
  ]);
});
