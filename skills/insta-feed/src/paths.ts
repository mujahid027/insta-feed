// Where everything lives, in one place. Each Brand gets one folder:
//
//   <home>/<brand-slug>/
//     profile.json
//     assets/                      optional logo and product photos
//     week-of-<YYYY-MM-DD>.plan.json
//     week-of-<YYYY-MM-DD>/        what the Operator opens:
//       1-mon-1.png, 2-tue-1.png, 2-tue-2.png, ...   every image, in posting order
//       captions.md                every caption, ready to copy
//       .week/                     hidden working files: week.json, post-<n>.json

import { homedir } from "node:os";
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { InstaFeedError } from "./errors.ts";
import { isSlug } from "./vocab.ts";
import type { PlannedPost } from "./types.ts";

export const instaFeedHome = () => process.env.INSTA_FEED_HOME ?? join(homedir(), "insta-feed");

export function brandFolder(slug: string, home = instaFeedHome()): string {
  if (!isSlug(slug)) throw new InstaFeedError(`"${slug}" isn't a valid Brand slug (lowercase letters, numbers and dashes).`);
  return join(home, slug);
}

export const profileFile = (brandDir: string) => join(brandDir, "profile.json");
export const assetsFolder = (brandDir: string) => join(brandDir, "assets");
export const weekFolder = (brandDir: string, weekOf: string) => join(brandDir, `week-of-${weekOf}`);
const workFolder = (weekDir: string) => join(weekDir, ".week");
export const weekFile = (weekDir: string) => join(workFolder(weekDir), "week.json");
export const postFile = (weekDir: string, postNumber: number) => join(workFolder(weekDir), `post-${postNumber}.json`);
export const captionsFile = (weekDir: string) => join(weekDir, "captions.md");
export const resetWorkFolder = (weekDir: string) => {
  rmSync(workFolder(weekDir), { recursive: true, force: true });
  mkdirSync(workFolder(weekDir), { recursive: true });
};

/** The Brand folder a week folder belongs to. */
export const brandFolderOfWeek = (weekDir: string) => dirname(weekDir);

/** Image file name: post number, day and slide number, so a folder sorts in posting order. */
export const imageName = (postNumber: number, post: PlannedPost, slideNumber: number) =>
  `${postNumber}-${post.day.toLowerCase()}-${slideNumber}.png`;

/** The post number an image belongs to, or undefined if the file isn't one of our images. */
export function postNumberOfImage(fileName: string): number | undefined {
  const match = /^(\d+)-[a-z]{3}-\d+\.png$/.exec(fileName);
  return match ? Number(match[1]) : undefined;
}

/** The post numbers saved in a week's working folder, in order. */
export const savedPostNumbers = (weekDir: string): number[] =>
  readdirSync(workFolder(weekDir))
    .map((f) => /^post-(\d+)\.json$/.exec(f)?.[1])
    .filter((n): n is string => n !== undefined)
    .map(Number)
    .sort((a, b) => a - b);
