import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);

const CANDIDATES = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];

function findChrome(): string {
  const chosen = process.env.INSTA_FEED_CHROME ?? CANDIDATES.find((p) => existsSync(p));
  if (!chosen) {
    throw new Error("insta-feed needs Google Chrome (or Chromium/Edge) to draw slides. Install it, or set INSTA_FEED_CHROME.");
  }
  return chosen;
}

/** Draws an HTML page to a PNG with headless Chrome: 1080×1350 (an Instagram portrait post) unless told otherwise. */
export async function screenshot(html: string, pngPath: string, size = { width: 1080, height: 1350 }): Promise<void> {
  const work = mkdtempSync(join(tmpdir(), "insta-feed-chrome-"));
  try {
    const page = join(work, "slide.html");
    writeFileSync(page, html);
    await run(
      findChrome(),
      [
        "--headless",
        "--disable-gpu",
        "--hide-scrollbars",
        "--no-first-run",
        "--no-default-browser-check",
        // Slides are self-contained: block every network lookup so nothing can be fetched.
        "--host-resolver-rules=MAP * ~NOTFOUND",
        "--disable-background-networking",
        `--user-data-dir=${join(work, "profile")}`,
        "--force-device-scale-factor=1",
        `--window-size=${size.width},${size.height}`,
        `--screenshot=${pngPath}`,
        pathToFileURL(page).href,
      ],
      { timeout: 60_000 },
    );
    if (!existsSync(pngPath)) throw new Error(`Chrome did not write ${pngPath}`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
