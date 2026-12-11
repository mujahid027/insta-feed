// The fixed vocabulary of a Content Plan, in one place. Names follow GLOSSARY.md.
import type { Angle, Format, Look, Topic } from "./types.ts";

export const TOPICS: readonly Topic[] = ["product", "adjacent"];
export const TOPIC_NAME: Record<Topic, string> = { product: "Product Post", adjacent: "Adjacent Topic" };

export const ANGLES: readonly Angle[] = ["funny", "educational", "brand-story"];
export const ANGLE_NAME: Record<Angle, string> = { funny: "Funny", educational: "Educational", "brand-story": "Brand Story" };
/** The small label printed at the top of a slide. */
export const ANGLE_KICKER: Record<Angle, string> = {
  funny: "Just for fun",
  educational: "Worth knowing",
  "brand-story": "Our story",
};

export const FORMATS: readonly Format[] = ["carousel", "illustrated-scene", "text-story", "quote-card"];
export const SLIDE_RANGE: Record<Format, readonly [min: number, max: number]> = {
  carousel: [4, 7],
  "illustrated-scene": [1, 1],
  "text-story": [1, 1],
  "quote-card": [1, 1],
};

/** Every setting a Look can take. The first of each is the default. */
export const LOOK_OPTIONS: { readonly [K in keyof Look]: readonly Look[K][] } = {
  style: ["clean-flat", "soft-3d", "hand-drawn", "bold-type"],
  font: ["serif", "sans", "rounded"],
  background: ["light", "tinted", "accent", "dark"],
  corners: ["round", "square"],
};
export const DEFAULT_LOOK: Look = { style: "clean-flat", font: "serif", background: "light", corners: "round" };

/** Each style's natural partners. Samples show these so every style looks clearly different. */
export const STYLE_PRESETS: Record<Look["style"], Look> = {
  "clean-flat": DEFAULT_LOOK,
  "soft-3d": { style: "soft-3d", font: "sans", background: "tinted", corners: "round" },
  "hand-drawn": { style: "hand-drawn", font: "rounded", background: "light", corners: "round" },
  "bold-type": { style: "bold-type", font: "sans", background: "accent", corners: "square" },
};

/** Joins options as "a, b or c". */
export const orList = (items: readonly string[]) =>
  items.length > 1 ? `${items.slice(0, -1).join(", ")} or ${items.at(-1)}` : (items[0] ?? "");

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/** The non-empty lines of a text-story slide. */
export const storyLines = (text: string): string[] =>
  text.split("\n").map((line) => line.trim()).filter(Boolean);

/** A file name allowed for a logo or photo in the Brand's assets folder. */
export const isAssetName = (name: string): boolean =>
  /^[A-Za-z0-9][\w.-]*\.(png|jpe?g|webp)$/i.test(name) && !name.includes("..");

export const isSlug = (s: unknown): s is string => typeof s === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s);
