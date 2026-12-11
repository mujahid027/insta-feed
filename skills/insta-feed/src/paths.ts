// Where everything lives, in one place. Each Brand gets one folder:
//
//   <home>/<brand-slug>/
//     profile.json
//     assets/                      optional logo and product photos
//     week-of-<YYYY-MM-DD>.plan.json
//     week-of-<YYYY-MM-DD>/
//       week.json
//       <n>-<day>-<title>/         one hand-over folder per post

import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { isSlug } from "./vocab.ts";
import type { PlannedPost } from "./types.ts";

export const instaFeedHome = () => process.env.INSTA_FEED_HOME ?? join(homedir(), "insta-feed");

export function brandFolder(slug: string, home = instaFeedHome()): string {
  if (!isSlug(slug)) throw new Error(`"${slug}" isn't a valid Brand slug (lowercase letters, numbers and dashes).`);
  return join(home, slug);
}

export const profileFile = (brandDir: string) => join(brandDir, "profile.json");
export const assetsFolder = (brandDir: string) => join(brandDir, "assets");
export const weekFolder = (brandDir: string, weekOf: string) => join(brandDir, `week-of-${weekOf}`);
export const weekFile = (weekDir: string) => join(weekDir, "week.json");
export const postFile = (postDir: string) => join(postDir, "post.json");

/** The Brand folder a post folder belongs to. */
export const brandFolderOfPost = (postDir: string) => dirname(dirname(postDir));

const toSlug = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "post";

export const postFolderName = (postNumber: number, post: PlannedPost) =>
  `${postNumber}-${toSlug(post.day)}-${toSlug(post.title)}`;

/** The post number at the start of a post folder's name, or NaN. */
export const postNumberOf = (folderName: string) => Number.parseInt(folderName, 10);
