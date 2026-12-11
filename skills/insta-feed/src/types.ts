// Domain types. Names follow GLOSSARY.md.

export type Topic = "product" | "adjacent";
export type Angle = "funny" | "educational" | "brand-story";
export type Format = "carousel" | "illustrated-scene" | "text-story" | "quote-card";

/** How a Brand's posts look. Chosen by the Operator from samples, or matched to their Style References. */
export interface Look {
  style: "clean-flat" | "soft-3d" | "hand-drawn" | "bold-type";
  font: "serif" | "sans" | "rounded";
  background: "light" | "tinted" | "accent" | "dark";
  corners: "round" | "square";
}

export interface BrandProfile {
  name: string;
  slug: string;
  sells: string;
  buyers: string;
  voice: string;
  colours: { background: string; ink: string; accent: string };
  /** Relative weight per Angle. An Angle that is missing or 0 is switched off. */
  angleMix: Partial<Record<Angle, number>>;
  /** Facts Brand Story and Product Posts may use. Nothing else may be claimed. */
  facts: string[];
  postsPerWeek?: number;
  /** The Brand's look. Missing means DEFAULT_LOOK. */
  look?: Look;
  /** Optional logo: a file name in the Brand's assets folder. */
  logo?: string;
  /** Notes taken from Style References: they shape the look only. */
  styleNotes?: string;
}

export interface Slide {
  /** On-slide text. For a text-story, five lines separated by "\n". */
  text: string;
  /** Optional illustration: one inline <svg> element, drawn in code. */
  art?: string;
  /** Optional real photo instead of a drawing: a file name in the Brand's assets folder. */
  photo?: string;
}

export interface PlannedPost {
  day: string;
  topic: Topic;
  angle: Angle;
  format: Format;
  title: string;
  /** The idea and research the post was planned from. Remakes start here. */
  idea: string;
  slides: Slide[];
  caption: string;
  hashtags: string[];
  sources: string[];
  /** Every piece of Operator feedback so far, oldest first. */
  feedback?: string[];
}

export interface ContentPlan {
  brand: string;
  weekOf: string;
  posts: PlannedPost[];
}

export interface Problem {
  /** 1-based post number, absent for week-level problems. */
  post?: number;
  message: string;
}
