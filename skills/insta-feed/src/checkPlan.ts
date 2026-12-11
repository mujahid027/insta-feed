import type { Angle, BrandProfile, ContentPlan, PlannedPost, Problem } from "./types.ts";
import {
  ANGLES,
  FORMATS,
  SLIDE_RANGE,
  TOPICS,
  WEEKDAYS,
  LOOK_OPTIONS,
  isAssetName,
  orList,
  isSlug,
  storyLines,
} from "./vocab.ts";

const MAX_SLIDE_WORDS = 15;
const MAX_STORY_LINE_WORDS = 10;
const STORY_LINES = 5;
const PRODUCT_SHARE = 1 / 5;

const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length;
const isHex = (c: unknown) => typeof c === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c);
const angleWeight = (profile: BrandProfile, angle: Angle) => {
  const w = profile.angleMix?.[angle];
  return typeof w === "number" && w > 0 ? w : 0;
};
const assetRule = "must be a png, jpg or webp file name from the Brand's assets folder.";

/** Every rule a Content Plan must meet before it is built. An empty list means it is ready. */
export function checkPlan(plan: ContentPlan, profile: BrandProfile): Problem[] {
  const profileProblems = checkProfile(profile);
  if (profileProblems.length) return profileProblems;

  const problems: Problem[] = [];
  const week = (message: string) => problems.push({ message });

  if (plan.brand !== profile.slug) {
    week(`The plan is for "${plan.brand}" but the Brand Profile is "${profile.slug}".`);
  }
  if (typeof plan.weekOf !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(plan.weekOf) || Number.isNaN(Date.parse(plan.weekOf))) {
    week(`The plan's weekOf "${plan.weekOf}" must be a date like 2026-12-14.`);
  }
  const posts: PlannedPost[] = Array.isArray(plan.posts) ? plan.posts : [];
  const postCount = posts.length;
  const wantPosts = profile.postsPerWeek ?? 5;
  if (postCount !== wantPosts) week(`The week has ${postCount} posts; it needs ${wantPosts}.`);

  const wantProduct = Math.max(1, Math.round(postCount * PRODUCT_SHARE));
  const productCount = posts.filter((p) => p?.topic === "product").length;
  if (postCount > 0 && productCount !== wantProduct) {
    week(`The week has ${productCount} Product Posts; it needs ${wantProduct}.`);
  }

  const totalWeight = ANGLES.reduce((sum, a) => sum + angleWeight(profile, a), 0);
  for (const angle of ANGLES) {
    const weight = angleWeight(profile, angle);
    if (!weight) continue; // switched off: reported per post below
    const allowed = Math.ceil((weight / totalWeight) * postCount) + 1;
    const used = posts.filter((p) => p?.angle === angle).length;
    if (used > allowed) {
      week(`The week uses the ${angle} Angle ${used} times; this Brand's mix allows at most ${allowed}.`);
    }
  }

  const daysSeen = new Set<string>();
  posts.forEach((post, i) => {
    const postNumber = i + 1;
    if (post && daysSeen.has(post.day)) {
      problems.push({ post: postNumber, message: `Post ${postNumber} is on ${post.day}, which already has a post.` });
    }
    if (post) daysSeen.add(post.day);
    const previous = posts[i - 1];
    if (previous && post && FORMATS.includes(post.format) && previous.format === post.format) {
      problems.push({
        post: postNumber,
        message: `Post ${postNumber} uses the same Format as the day before (${post.format}).`,
      });
    }
    problems.push(...checkPost(post, postNumber, profile));
  });
  return problems;
}

/** Whether a Brand Profile is safe and complete enough to plan with. */
export function checkProfile(profile: BrandProfile): Problem[] {
  const problems: Problem[] = [];
  const say = (message: string) => problems.push({ message: `The Brand Profile ${message}` });
  if (!profile || typeof profile !== "object") return [{ message: "The Brand Profile is missing." }];
  if (!isSlug(profile.slug)) say(`slug "${profile.slug}" must be lowercase letters, numbers and dashes.`);
  if (typeof profile.name !== "string" || !profile.name.trim()) say("needs a name.");
  for (const key of ["background", "ink", "accent"] as const) {
    const colour = profile.colours?.[key];
    if (!isHex(colour)) say(`colour ${key} "${colour}" must be a hex colour like #F4EFE6.`);
  }
  if (!ANGLES.some((a) => angleWeight(profile, a) > 0)) say("has no Angle switched on.");
  const perWeek = profile.postsPerWeek;
  if (perWeek !== undefined && !(Number.isInteger(perWeek) && perWeek >= 1 && perWeek <= WEEKDAYS.length)) {
    say(`postsPerWeek must be a whole number from 1 to ${WEEKDAYS.length}.`);
  }
  if (profile.logo !== undefined && !isAssetName(profile.logo)) say(`logo "${profile.logo}" ${assetRule}`);
  if (profile.look !== undefined) {
    for (const key of Object.keys(LOOK_OPTIONS) as (keyof typeof LOOK_OPTIONS)[]) {
      const value = profile.look?.[key];
      if (!(LOOK_OPTIONS[key] as readonly string[]).includes(value as string)) {
        say(`look ${key} "${value}" must be one of ${orList(LOOK_OPTIONS[key])}.`);
      }
    }
  }
  return problems;
}

/** The rules for one post on its own, such as a look sample: the Brand Profile and the post itself. */
export function checkSinglePost(post: PlannedPost, profile: BrandProfile): Problem[] {
  const profileProblems = checkProfile(profile);
  return profileProblems.length ? profileProblems : checkPost(post, 1, profile);
}

const FORBIDDEN_IN_ART = [
  /<\s*(script|style|foreignObject|image|img|iframe|a|use|feImage|audio|video|object|embed)[\s>/]/i,
  /<!/, // DOCTYPE, ENTITY, CDATA
  /\son[a-z]+\s*=/i, // event handlers
  /\b(?:xlink:)?href\s*=/i, // any link
  /\bsrc\s*=/i,
  /url\(\s*['"]?\s*(?!#)/i, // url() to anything but an in-drawing #id
  /@import/i,
  /attributeName\s*=\s*['"]?\s*(?:xlink:)?href/i,
];

function checkPost(post: PlannedPost, postNumber: number, profile: BrandProfile): Problem[] {
  const problems: Problem[] = [];
  const say = (rest: string) => problems.push({ post: postNumber, message: `Post ${postNumber}${rest}` });
  if (!post || typeof post !== "object") {
    say(" is not a post.");
    return problems;
  }

  if (!(WEEKDAYS as readonly string[]).includes(post.day)) {
    say(` has day "${post.day}"; use ${WEEKDAYS.slice(0, -1).join(", ")} or ${WEEKDAYS.at(-1)}.`);
  }
  if (!TOPICS.includes(post.topic)) say(` has an unknown Topic "${post.topic}"; use product or adjacent.`);
  if (!ANGLES.includes(post.angle)) {
    say(` has an unknown Angle "${post.angle}"; use funny, educational or brand-story.`);
  } else if (!angleWeight(profile, post.angle)) {
    say(` uses the ${post.angle} Angle, which this Brand has switched off.`);
  }
  const knownFormat = FORMATS.includes(post.format);
  if (!knownFormat) {
    say(` has an unknown Format "${post.format}"; use ${FORMATS.slice(0, -1).join(", ")} or ${FORMATS.at(-1)}.`);
  }

  if (!Array.isArray(post.slides) || post.slides.length === 0) {
    say(" needs a list of slides.");
  } else {
    if (knownFormat) {
      const [min, max] = SLIDE_RANGE[post.format];
      const count = post.slides.length;
      if (count < min || count > max) {
        say(` is a ${post.format} with ${count} slides; it needs ${min === max ? min : `${min} to ${max}`}.`);
      }
    }
    post.slides.forEach((slide, s) => {
      const where = `, slide ${s + 1}`;
      if (!slide || typeof slide.text !== "string") {
        say(`${where} has no text.`);
        return;
      }
      if (slide.art !== undefined && slide.photo !== undefined) say(`${where} has a drawing and a photo; use one.`);
      else if (post.format === "illustrated-scene" && !slide.art && !slide.photo) say(`${where} needs a drawing or a photo.`);
      if (slide.photo !== undefined && !isAssetName(slide.photo)) say(`${where} photo "${slide.photo}" ${assetRule}`);
      if (slide.art !== undefined) checkArt(slide.art, (rest) => say(`${where}${rest}`));

      if (post.format === "text-story") {
        const lines = storyLines(slide.text);
        if (lines.length !== STORY_LINES) say(` is a text-story with ${lines.length} lines; it needs ${STORY_LINES}.`);
        lines.forEach((line, l) => {
          const words = wordCount(line);
          if (words > MAX_STORY_LINE_WORDS) {
            say(`${where}, line ${l + 1} has ${words} words; keep story lines to ${MAX_STORY_LINE_WORDS}.`);
          }
        });
      } else {
        const words = wordCount(slide.text);
        if (words > MAX_SLIDE_WORDS) {
          say(`${where} has ${words} words; keep it to ${MAX_SLIDE_WORDS} and move the rest to the caption.`);
        }
      }
    });
  }

  if (typeof post.caption !== "string" || !post.caption.trim()) say(" has no caption.");

  if (!Array.isArray(post.hashtags)) {
    say(" needs a list of hashtags.");
  } else {
    const tags = post.hashtags.length;
    if (tags < 1 || tags > 3) say(` has ${tags} hashtags; it needs 1 to 3.`);
    for (const tag of post.hashtags) {
      if (typeof tag !== "string" || !/^#[\p{L}\p{N}_]+$/u.test(tag)) {
        say(` has a broken hashtag "${tag}"; write it as #word with no spaces.`);
      }
    }
  }

  if (!Array.isArray(post.sources)) {
    say(" needs a list of sources (it can be empty).");
  } else {
    for (const source of post.sources) {
      if (typeof source !== "string" || !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(source)) {
        say(` has a source that isn't a web link: "${source}".`);
      }
    }
    if (post.angle === "educational" && post.sources.length === 0) say(" is Educational but lists no sources.");
  }

  return problems;
}

function checkArt(art: string, say: (rest: string) => void) {
  const svg = typeof art === "string" ? art.trim() : "";
  const svgTags = svg.match(/<svg[\s>]/gi)?.length ?? 0;
  if (!/^<svg[\s>][\s\S]*<\/svg>$/i.test(svg) || svgTags !== 1) {
    say(" art must be a single inline <svg> drawn in code.");
  } else if (FORBIDDEN_IN_ART.some((rule) => rule.test(svg))) {
    say(" art must not contain scripts, styles, event handlers, images or links.");
  }
}
