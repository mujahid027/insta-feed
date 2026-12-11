#!/usr/bin/env node
// insta-feed command line, run by the skill.
//   node cli.ts where <brand-slug>     print the Brand's folder (profile.json and assets/ live there)
//   node cli.ts check <plan.json>      list rule problems in a Content Plan
//   node cli.ts build <plan.json>      check, then draw the week into <brand folder>/week-of-<date>/
//   node cli.ts samples <sample-post.json> <brand-slug>
//                                      draw one sample post in every look into <brand folder>/look-samples/
//   node cli.ts remake <week-folder> <post-number>
//                                      redraw one post from its (already rewritten) .week/post-<n>.json
// The Brand folders live in $INSTA_FEED_HOME, or ~/insta-feed.

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildWeek, drawLookSamples, PlanProblems, rebuildPost } from "./buildWeek.ts";
import { checkPlan } from "./checkPlan.ts";
import { InstaFeedError } from "./errors.ts";
import { brandFolder, brandFolderOfWeek, profileFile, weekFolder } from "./paths.ts";
import type { BrandProfile, ContentPlan, PlannedPost } from "./types.ts";

const USAGE =
  "Usage: node cli.ts where <brand-slug> | check <plan.json> | build <plan.json> | samples <sample-post.json> <brand-slug> | remake <week-folder> <post-number>";

class Stop extends InstaFeedError {}

function readJson<T>(file: string, what: string): T {
  if (!existsSync(file)) throw new Stop(`No ${what} at ${file}.`);
  try {
    return JSON.parse(readFileSync(file, "utf8")) as T;
  } catch (e) {
    throw new Stop(`The ${what} at ${file} isn't valid JSON: ${(e as Error).message}`);
  }
}

const loadProfile = (brandDir: string) =>
  readJson<BrandProfile>(profileFile(brandDir), "Brand Profile (create it first: SKILL.md step 1)");

function loadPlan(file: string | undefined): ContentPlan {
  if (!file) throw new Stop(USAGE);
  const plan = readJson<ContentPlan>(resolve(file), "Content Plan");
  if (!plan || typeof plan.brand !== "string") throw new Stop(`The Content Plan at ${file} has no "brand".`);
  return plan;
}

async function main(cmd: string | undefined, arg: string | undefined, arg2: string | undefined): Promise<number> {
  switch (cmd) {
    case "where": {
      if (!arg) throw new Stop(USAGE);
      console.log(brandFolder(arg));
      return 0;
    }
    case "check": {
      const plan = loadPlan(arg);
      const problems = checkPlan(plan, loadProfile(brandFolder(plan.brand)));
      if (!problems.length) console.log("OK: the plan meets every rule.");
      for (const p of problems) console.log(`- ${p.message}`);
      return problems.length ? 1 : 0;
    }
    case "build": {
      const plan = loadPlan(arg);
      const brandDir = brandFolder(plan.brand);
      const built = await buildWeek(plan, loadProfile(brandDir), brandDir);
      const images = built.reduce((sum, b) => sum + b.images.length, 0);
      console.log(`Built ${built.length} posts (${images} images) in one folder:`);
      console.log(weekFolder(brandDir, plan.weekOf));
      return 0;
    }
    case "samples": {
      if (!arg || !arg2) throw new Stop(USAGE);
      const post = readJson<PlannedPost>(resolve(arg), "sample post");
      const brandDir = brandFolder(arg2);
      const samples = await drawLookSamples(post, loadProfile(brandDir), brandDir);
      console.log("Drew the sample in every look. Show the Operator:");
      console.log(samples.compare);
      return 0;
    }
    case "remake": {
      const postNumber = Number(arg2);
      if (!arg || !Number.isInteger(postNumber) || postNumber < 1) throw new Stop(USAGE);
      const weekDir = resolve(arg);
      const built = await rebuildPost(weekDir, postNumber, loadProfile(brandFolderOfWeek(weekDir)));
      console.log(`Remade post ${built.postNumber} (${built.images.length} images) in ${weekDir}`);
      return 0;
    }
    default:
      throw new Stop(USAGE);
  }
}

try {
  process.exitCode = await main(process.argv[2], process.argv[3], process.argv[4]);
} catch (e) {
  if (e instanceof InstaFeedError) {
    console.error(e.message);
    process.exitCode = e instanceof PlanProblems ? 1 : 2;
  } else {
    throw e;
  }
}
