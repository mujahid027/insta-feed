import type { BrandProfile, PlannedPost } from "./types.ts";
import { ANGLE_KICKER, storyLines } from "./vocab.ts";

/** Logo and photo files from the Brand's assets folder, by file name, as data: URIs. */
export type Assets = Map<string, string>;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const cssColour = (c: string) => (/^#[0-9a-f]{3,8}$/i.test(c) ? c : "#000");

/** One slide of a post as a complete HTML page, sized 1080×1350. */
export function slideHtml(post: PlannedPost, index: number, profile: BrandProfile, assets: Assets): string {
  const slide = post.slides[index]!;
  const total = post.slides.length;
  const photo = slide.photo ? assets.get(slide.photo) : undefined;
  const art = photo
    ? `<div class="art photo"><img src="${photo}" alt=""></div>`
    : slide.art
      ? `<div class="art">${slide.art}</div>`
      : "";
  const spot = art ? `<div class="mini">${art}</div>` : "";
  const kicker = `<div class="kicker">${ANGLE_KICKER[post.angle]}</div>`;
  const text = esc(slide.text.trim());

  let body: string;
  switch (post.format) {
    case "text-story": {
      const lines = storyLines(slide.text).map((line) => `<li>${esc(line)}</li>`).join("");
      body = `${kicker}<ol class="story">${lines}</ol>${spot}`;
      break;
    }
    case "quote-card":
      body = `${kicker}<div class="quote"><span class="mark">“</span><p>${text}</p></div>${spot}`;
      break;
    case "illustrated-scene":
      body = `${art || '<div class="art"></div>'}<p class="caption-line">${text}</p>`;
      break;
    case "carousel":
      body =
        index === 0
          ? `${kicker}<h1>${text}</h1>${art}`
          : `<div class="num">${String(index + 1).padStart(2, "0")}</div><p class="point">${text}</p>${art}`;
      break;
  }

  const counter =
    post.format === "carousel"
      ? index === 0
        ? `<span>Swipe &rarr;</span>`
        : `<span>${index + 1} / ${total}</span>`
      : "";

  const logoSrc = profile.logo ? assets.get(profile.logo) : undefined;
  const logo = logoSrc
    ? `<img class="logo" src="${logoSrc}" alt="${esc(profile.name)}">`
    : `<span class="brand">${esc(profile.name)}</span>`;

  const { background, ink, accent } = profile.colours;
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
:root { --bg: ${cssColour(background)}; --ink: ${cssColour(ink)}; --accent: ${cssColour(accent)};
  --accent-dark: color-mix(in srgb, var(--accent) 78%, #000); --accent-light: color-mix(in srgb, var(--accent) 65%, #fff);
  --accent-pale: color-mix(in srgb, var(--accent) 12%, var(--bg)); --accent-mist: color-mix(in srgb, var(--accent) 22%, var(--bg));
  --ink-soft: color-mix(in srgb, var(--ink) 45%, var(--bg)); --mist: color-mix(in srgb, var(--ink) 14%, var(--bg)); }
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 1080px; height: 1350px; overflow: hidden; background: var(--bg); color: var(--ink); }
body { font-family: "Iowan Old Style", "Palatino", Georgia, serif; -webkit-font-smoothing: antialiased; }
.frame { position: relative; width: 1080px; height: 1350px; padding: 96px 96px 150px; display: flex; flex-direction: column; gap: 40px; }
.kicker { font: 600 26px/1 "Avenir Next", "Helvetica Neue", Arial, sans-serif; letter-spacing: .22em; text-transform: uppercase; color: var(--accent); }
h1 { font-size: 92px; line-height: 1.05; font-weight: 600; letter-spacing: -.01em; }
.num { font-size: 120px; line-height: .9; color: var(--accent); font-style: italic; }
.point { font-size: 66px; line-height: 1.15; }
.solo { justify-content: center; }
.solo .point, .solo h1 { font-size: 96px; line-height: 1.08; }
.solo .num { font-size: 160px; }
.caption-line { font-size: 60px; line-height: 1.18; }
.story { list-style: none; display: flex; flex-direction: column; gap: 30px; font-size: 56px; line-height: 1.2; flex: 1; justify-content: center; }
.story li:last-child { color: var(--accent); font-style: italic; }
.quote { flex: 1; display: flex; flex-direction: column; justify-content: center; }
.quote .mark { font-size: 260px; line-height: .6; color: var(--accent); height: 120px; }
.quote p { font-size: 84px; line-height: 1.1; font-weight: 600; }
.art { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; border-radius: 48px; overflow: hidden; background: var(--accent-pale); }
.mini .art { height: 300px; flex: none; }
.art.photo { padding: 0; overflow: hidden; background: color-mix(in srgb, var(--accent) 8%, var(--bg)); }
.art.photo img { width: 100%; height: 100%; object-fit: contain; }
footer .logo { height: 56px; max-width: 360px; object-fit: contain; object-position: left center; }
/* Clean flat illustration: filled shapes, no outlines, a small fixed palette built from the Brand's colours. */
.art svg { display: block; width: 100%; height: 100%; fill: var(--ink); stroke: none; }
.art .paper { fill: var(--bg); } .art .white { fill: #fff; }
.art .accent { fill: var(--accent); } .art .accent-dark { fill: var(--accent-dark); } .art .accent-light { fill: var(--accent-light); }
.art .accent-pale { fill: var(--accent-pale); } .art .accent-mist { fill: var(--accent-mist); }
.art .ink { fill: var(--ink); } .art .ink-soft { fill: var(--ink-soft); } .art .mist { fill: var(--mist); }
.art .shadow { fill: var(--ink); opacity: .1; }
.art .skin { fill: #E9B48F; } .art .skin-shade { fill: #D99A73; } .art .skin-dark { fill: #A86F4C; } .art .skin-dark-shade { fill: #8C5A3C; }
.art .hair { fill: #2B211C; } .art .hair-brown { fill: #6B4A3A; } .art .hair-grey { fill: #B8B2AC; }
.art .blush { fill: #F28B82; opacity: .55; }
.art .line, .art .line-soft, .art .line-accent { fill: none; stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; }
.art .line { stroke: var(--ink); } .art .line-soft { stroke: var(--ink-soft); } .art .line-accent { stroke: var(--accent-dark); }
.art .thick { stroke-width: 10; }
footer { position: absolute; left: 96px; right: 96px; bottom: 64px; display: flex; justify-content: space-between; align-items: center;
  font: 600 24px/1 "Avenir Next", "Helvetica Neue", Arial, sans-serif; letter-spacing: .18em; text-transform: uppercase; opacity: .75; }
footer .brand::before { content: ""; display: inline-block; width: 14px; height: 14px; border-radius: 50%; background: var(--accent); margin-right: 14px; vertical-align: 1px; }
</style></head>
<body><div class="frame${post.format === "carousel" && !art ? " solo" : ""}">
${body}
<footer>${logo}${counter}</footer>
</div></body></html>`;
}
