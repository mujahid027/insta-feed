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
    "Post 2, slide 1 art must not contain scripts, styles, event handlers, images or links.",
    "Post 2, slide 3 art must not contain scripts, styles, event handlers, images or links.",
  ]);
});

test("a broken post gets a clear message instead of a crash", () => {
  const plan = goodPlan();
  const broken = plan.posts[0] as unknown as Record<string, unknown>;
  broken.topic = "ad";
  broken.format = "reel";
  delete broken.hashtags;
  assert.deepEqual(messages(plan), [
    'Post 1 has an unknown Topic "ad"; use product or adjacent.',
    'Post 1 has an unknown Format "reel"; use carousel, illustrated-scene, text-story or quote-card.',
    "Post 1 needs a list of hashtags.",
  ]);
});

test("a Brand Profile that can't be used is reported before anything else", () => {
  assert.deepEqual(messages(goodPlan(), brand({ slug: "../..", angleMix: { funny: -1 } })), [
    'The Brand Profile slug "../.." must be lowercase letters, numbers and dashes.',
    "The Brand Profile has no Angle switched on.",
  ]);
});

test("the plan belongs to this Brand and names a real week", () => {
  const plan = goodPlan();
  plan.brand = "someone-else";
  plan.weekOf = "next week";
  assert.deepEqual(messages(plan), [
    'The plan is for "someone-else" but the Brand Profile is "dreamy-mattress".',
    'The plan\'s weekOf "next week" must be a date like 2026-12-14.',
  ]);
});

test("Angles follow the Brand's mix, so a week can't be all one Angle", () => {
  const plan = goodPlan();
  plan.posts[1]!.angle = "funny";
  plan.posts[3]!.angle = "funny";
  assert.deepEqual(messages(plan), ["The week uses the funny Angle 4 times; this Brand's mix allows at most 3."]);
});

test("a negative Angle weight counts as switched off", () => {
  const profile = brand({ angleMix: { funny: -1, educational: 2, "brand-story": 1 } });
  assert.deepEqual(messages(goodPlan(), profile), [
    "Post 1 uses the funny Angle, which this Brand has switched off.",
    "Post 5 uses the funny Angle, which this Brand has switched off.",
  ]);
});

test("each post is on its own weekday", () => {
  const plan = goodPlan();
  plan.posts[1]!.day = "Monday";
  plan.posts[4]!.day = "Mon";
  assert.deepEqual(messages(plan), [
    'Post 2 has day "Monday"; use Mon, Tue, Wed, Thu, Fri, Sat or Sun.',
    "Post 5 is on Mon, which already has a post.",
  ]);
});

test("text-story lines are short: at most 10 words each", () => {
  const plan = goodPlan();
  plan.posts[2]!.slides[0]!.text =
    "One.\nThen one very long line that just keeps going and going on.\nThree.\nFour.\nFive.";
  assert.deepEqual(messages(plan), ["Post 3, slide 1, line 2 has 12 words; keep story lines to 10."]);
});

test("an illustrated-scene needs a drawing or a photo", () => {
  const plan = goodPlan();
  delete plan.posts[0]!.slides[0]!.art;
  assert.deepEqual(messages(plan), ["Post 1, slide 1 needs a drawing or a photo."]);
});

test("sources are web links", () => {
  const plan = goodPlan();
  plan.posts[3]!.sources = ["trust me"];
  assert.deepEqual(messages(plan), ['Post 4 has a source that isn\'t a web link: "trust me".']);
});

test("drawings can't sneak in styles, local files or a second <svg>", () => {
  const plan = goodPlan();
  plan.posts[0]!.slides[0]!.art = '<svg><style>@import "https://e.com/x.css"</style></svg>';
  plan.posts[1]!.slides[0]!.art = '<svg><image href="/Users/x/photo.jpg"/></svg>';
  plan.posts[1]!.slides[2]!.art = "<svg></svg><svg></svg>";
  assert.deepEqual(messages(plan), [
    "Post 1, slide 1 art must not contain scripts, styles, event handlers, images or links.",
    "Post 2, slide 1 art must not contain scripts, styles, event handlers, images or links.",
    "Post 2, slide 3 art must be a single inline <svg> drawn in code.",
  ]);
});

test("a photo is a plain file name from the Brand's assets folder, used instead of a drawing", () => {
  const plan = goodPlan();
  plan.posts[0]!.slides[0] = { text: "Our mattress.", photo: "mattress.jpg" };
  assert.deepEqual(messages(plan), []);
  plan.posts[0]!.slides[0] = { text: "Our mattress.", photo: "../secret.png" };
  plan.posts[3]!.slides[0] = { text: "Both.", photo: "a.png", art: "<svg></svg>" };
  assert.deepEqual(messages(plan), [
    'Post 1, slide 1 photo "../secret.png" must be a png, jpg or webp file name from the Brand\'s assets folder.',
    "Post 4, slide 1 has a drawing and a photo; use one.",
  ]);
});

test("a logo is a plain file name too", () => {
  assert.deepEqual(messages(goodPlan(), brand({ logo: "logo.png" })), []);
  assert.deepEqual(messages(goodPlan(), brand({ logo: "/etc/logo.png" })), [
    'The Brand Profile logo "/etc/logo.png" must be a png, jpg or webp file name from the Brand\'s assets folder.',
  ]);
});

test("a Brand can choose its own look; a broken look is reported", () => {
  const look = { style: "soft-3d", font: "sans", background: "accent", corners: "square" } as const;
  assert.deepEqual(messages(goodPlan(), brand({ look })), []);
  const broken = { style: "neon", font: "comic", background: "rainbow", corners: "wavy" };
  assert.deepEqual(messages(goodPlan(), brand({ look: broken as never })), [
    'The Brand Profile look style "neon" must be one of clean-flat, soft-3d, hand-drawn or bold-type.',
    'The Brand Profile look font "comic" must be one of serif, sans or rounded.',
    'The Brand Profile look background "rainbow" must be one of light, tinted, accent or dark.',
    'The Brand Profile look corners "wavy" must be one of round or square.',
  ]);
});
