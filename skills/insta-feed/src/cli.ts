#!/usr/bin/env node
// insta-feed command line, run by the skill.
//   node cli.ts where <brand-slug>     print the Brand's folder (profile.json and assets/ live there)
//   node cli.ts check <plan.json>      list rule problems in a Content Plan
//   node cli.ts build <plan.json>      check, then draw the week into <brand folder>/week-of-<date>/
//   node cli.ts remake <post-folder>   redraw one post from its (already rewritten) post.json
// The Brand folders live in $INSTA_FEED_HOME, or ~/insta-feed.

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildWeek, PlanProblems, rebuildPost } from "./buildWeek.ts";
import { checkPlan } from "./checkPlan.ts";
import { brandFolder, brandFolderOfPost, profileFile } from "./paths.ts";
import type { BrandProfile, ContentPlan } from "./types.ts";

const USAGE = "Usage: node cli.ts where <brand-slug> | check <plan.json> | build <plan.json> | remake <post-folder>";

class Stop extends Error {}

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

async function main(cmd: string | undefined, arg: string | undefined): Promise<number> {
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
      console.log(`Built ${built.length} posts:`);
      for (const b of built) console.log(`- ${b.dir} (${b.slides.length} slides)`);
      return 0;
    }
    case "remake": {
      if (!arg) throw new Stop(USAGE);
      const postDir = resolve(arg);
      const built = await rebuildPost(postDir, loadProfile(brandFolderOfPost(postDir)));
      console.log(`Remade ${built.dir} (${built.slides.length} slides)`);
      return 0;
    }
    default:
      throw new Stop(USAGE);
  }
}

try {
  process.exitCode = await main(process.argv[2], process.argv[3]);
} catch (e) {
  if (e instanceof PlanProblems || e instanceof Stop || (e instanceof Error && /valid Brand slug/.test(e.message))) {
    console.error((e as Error).message);
    process.exitCode = e instanceof PlanProblems ? 1 : 2;
  } else {
    throw e;
  }
}
