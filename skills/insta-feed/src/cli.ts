#!/usr/bin/env node
// insta-feed command line, run by the skill.
//   node cli.ts check <plan.json>    list rule problems in a Content Plan
//   node cli.ts build <plan.json>    check, then draw the week into <home>/<brand>/week-of-<date>/
//   node cli.ts remake <post-folder> redraw one post from its (already rewritten) post.json
//   node cli.ts where <brand-slug>   print where a Brand's profile lives
// <home> is $INSTA_FEED_HOME, or ~/insta-feed.

import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { buildWeek, PlanProblems, rebuildPost } from "./buildWeek.ts";
import { checkPlan } from "./checkPlan.ts";
import type { BrandProfile, ContentPlan } from "./types.ts";

const home = process.env.INSTA_FEED_HOME ?? join(homedir(), "insta-feed");
const profilePath = (brand: string) => join(home, brand, "profile.json");
const readJson = <T>(file: string): T => JSON.parse(readFileSync(file, "utf8")) as T;

function loadProfile(file: string): BrandProfile {
  if (!existsSync(file)) {
    console.error(`No Brand Profile at ${file}. Create it first (see SKILL.md, step 1).`);
    process.exit(2);
  }
  return readJson<BrandProfile>(file);
}

const [cmd, arg] = process.argv.slice(2);

try {
  switch (cmd) {
    case "where":
      console.log(profilePath(arg!));
      break;
    case "check": {
      const plan = readJson<ContentPlan>(arg!);
      const problems = checkPlan(plan, loadProfile(profilePath(plan.brand)));
      if (!problems.length) console.log("OK: the plan meets every rule.");
      for (const p of problems) console.log(`- ${p.message}`);
      process.exit(problems.length ? 1 : 0);
    }
    case "build": {
      const plan = readJson<ContentPlan>(arg!);
      const out = join(home, plan.brand, `week-of-${plan.weekOf}`);
      const built = await buildWeek(plan, loadProfile(profilePath(plan.brand)), out);
      console.log(`Built ${built.length} posts in ${out}`);
      for (const b of built) console.log(`- ${b.dir} (${b.slides.length} slides)`);
      break;
    }
    case "remake": {
      const dir = resolve(arg!);
      const built = await rebuildPost(dir, loadProfile(join(dirname(dirname(dir)), "profile.json")));
      console.log(`Remade ${built.dir} (${built.slides.length} slides)`);
      break;
    }
    default:
      console.error("Usage: node cli.ts check|build <plan.json> | remake <post-folder> | where <brand-slug>");
      process.exit(2);
  }
} catch (e) {
  if (e instanceof PlanProblems) {
    console.error(e.message);
    process.exit(1);
  }
  throw e;
}
