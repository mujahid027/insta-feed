import type { BrandProfile, PlannedPost } from "./types.ts";
import { ANGLE_KICKER, DEFAULT_LOOK, storyLines } from "./vocab.ts";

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
  const look = { ...DEFAULT_LOOK, ...profile.look };
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
:root { --bg: ${cssColour(background)}; --ink: ${cssColour(ink)}; --accent: ${cssColour(accent)};
  --accent-dark: color-mix(in srgb, var(--accent) 78%, #000); --accent-light: color-mix(in srgb, var(--accent) 65%, #fff);
  --accent-pale: color-mix(in srgb, var(--accent) 12%, var(--bg)); --accent-mist: color-mix(in srgb, var(--accent) 22%, var(--bg));
  --ink-soft: color-mix(in srgb, var(--ink) 45%, var(--bg)); --mist: color-mix(in srgb, var(--ink) 14%, var(--bg)); }
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 1080px; height: 1350px; overflow: hidden; }
body { -webkit-font-smoothing: antialiased; }

/* The Brand's look: background, font and corners are settings; the style changes how drawings render. */
.bg-light { --page: var(--bg); --text: var(--ink); --hi: var(--accent); }
.bg-tinted { --page: var(--accent-pale); --text: var(--ink); --hi: var(--accent-dark); }
.bg-accent { --page: var(--accent); --text: #fff; --hi: color-mix(in srgb, #fff 78%, var(--accent)); }
.bg-dark { --page: var(--ink); --text: var(--bg); --hi: var(--accent-light); }
.font-serif { --font: "Iowan Old Style", "Palatino", Georgia, serif; }
.font-sans { --font: "Avenir Next", "Helvetica Neue", Arial, sans-serif; }
.font-rounded { --font: "Arial Rounded MT Bold", "SF Pro Rounded", Nunito, "Avenir Next", sans-serif; }
.corners-round { --radius: 48px; } .corners-square { --radius: 6px; }

.frame { position: relative; width: 1080px; height: 1350px; padding: 96px 96px 150px; display: flex; flex-direction: column; gap: 40px;
  background: var(--page); color: var(--text); font-family: var(--font); }
.kicker { font: 600 26px/1 "Avenir Next", "Helvetica Neue", Arial, sans-serif; letter-spacing: .22em; text-transform: uppercase; color: var(--hi); }
h1 { font-size: 92px; line-height: 1.05; font-weight: 600; letter-spacing: -.01em; }
.num { font-size: 120px; line-height: .9; color: var(--hi); font-style: italic; }
.point { font-size: 66px; line-height: 1.15; }
.solo { justify-content: center; }
.solo .point, .solo h1 { font-size: 96px; line-height: 1.08; }
.solo .num { font-size: 160px; }
.caption-line { font-size: 60px; line-height: 1.18; }
.story { list-style: none; display: flex; flex-direction: column; gap: 30px; font-size: 56px; line-height: 1.2; flex: 1; justify-content: center; }
.story li:last-child { color: var(--hi); font-style: italic; }
.quote { flex: 1; display: flex; flex-direction: column; justify-content: center; }
.quote .mark { font-size: 260px; line-height: .6; color: var(--hi); height: 120px; }
.quote p { font-size: 84px; line-height: 1.1; font-weight: 600; }
.art { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; border-radius: var(--radius); overflow: hidden; background: var(--accent-pale); position: relative; }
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

/* soft-3d: every shape is lit like soft clay, every object casts a shadow, and the card gets a sheen. */
.look-soft-3d .art svg g :is(rect, circle, ellipse, path, polygon):not(.shadow):not(.blush):not(.line):not(.line-soft):not(.line-accent) {
  filter: url(#clay); }
.look-soft-3d .art svg > g { filter: drop-shadow(0 16px 18px color-mix(in srgb, var(--ink) 28%, transparent)); }
.look-soft-3d .art { box-shadow: 0 40px 70px -36px color-mix(in srgb, var(--ink) 55%, transparent);
  background: radial-gradient(70% 60% at 50% 42%, #fff 0%, var(--accent-pale) 55%, var(--accent-mist) 100%); }
/* the flat backdrop gives way to a glowing spotlight */
.look-soft-3d .art svg > :is(.accent-pale, .accent-mist) { display: none; }
.look-soft-3d .art::after { content: ""; position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(160deg, rgba(255,255,255,.38), transparent 45%, color-mix(in srgb, var(--ink) 8%, transparent)); }

/* hand-drawn: thick ink outlines, a visible wobble and paper texture on the same shapes. */
.look-hand-drawn .art svg { filter: url(#wobble); }
.look-hand-drawn .art svg :is(rect, circle, ellipse, path, polygon):not(.accent-pale):not(.accent-mist):not(.shadow):not(.blush):not(.line):not(.line-soft):not(.line-accent) {
  stroke: var(--ink); stroke-width: 7; stroke-linejoin: round; }
.look-hand-drawn .art .line, .look-hand-drawn .art .line-soft, .look-hand-drawn .art .line-accent { stroke-width: 7; }
/* the drawing becomes a tilted white sticker with a thick border and a hard shadow, on plain paper */
.look-hand-drawn .art { background: #fff; border: 7px solid var(--ink); border-radius: 28px; transform: rotate(-2deg);
  box-shadow: 14px 14px 0 var(--ink); margin: 10px 18px 18px 6px; }
.look-hand-drawn .art svg > :is(.accent-pale) { fill: #fff; }
.look-hand-drawn .art svg > :is(.accent-mist) { fill: var(--accent-pale); }
.look-hand-drawn .art::after { content: ""; position: absolute; inset: 0; pointer-events: none; opacity: .5; mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .12 0'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)'/%3E%3C/svg%3E"); }

/* bold-type: the words lead; the drawing becomes a supporting spot. */
.look-bold-type h1, .look-bold-type .point { font-size: 96px; line-height: 1.04; font-weight: 600; }
.look-bold-type .caption-line { order: -1; font-size: 104px; line-height: 1.04; font-weight: 600; letter-spacing: -.01em; }
.look-bold-type .art:not(.photo) { flex: none; height: 600px; }
.look-bold-type .mini .art { height: 300px; }
.look-bold-type .frame { justify-content: space-between; }
footer { position: absolute; left: 96px; right: 96px; bottom: 64px; display: flex; justify-content: space-between; align-items: center;
  font: 600 24px/1 "Avenir Next", "Helvetica Neue", Arial, sans-serif; letter-spacing: .18em; text-transform: uppercase; opacity: .75; }
footer .brand::before { content: ""; display: inline-block; width: 14px; height: 14px; border-radius: 50%; background: var(--hi); margin-right: 14px; vertical-align: 1px; }
</style></head>
<body class="look-${look.style} bg-${look.background} font-${look.font} corners-${look.corners}">
<svg width="0" height="0" style="position:absolute">
<filter id="wobble"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter>
<filter id="clay" x="-10%" y="-10%" width="120%" height="120%">
  <feGaussianBlur in="SourceAlpha" stdDeviation="10" result="soft"/>
  <feSpecularLighting in="soft" surfaceScale="6" specularConstant=".75" specularExponent="16" lighting-color="#fff" result="spec"><fePointLight x="-400" y="-600" z="500"/></feSpecularLighting>
  <feComposite in="spec" in2="SourceAlpha" operator="in" result="shine"/>
  <feOffset in="SourceAlpha" dy="-12" result="up"/><feGaussianBlur in="up" stdDeviation="9" result="upSoft"/>
  <feComposite in="SourceAlpha" in2="upSoft" operator="out" result="rim"/>
  <feFlood flood-color="#000" flood-opacity=".22"/><feComposite in2="rim" operator="in" result="shade"/>
  <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="shine"/><feMergeNode in="shade"/></feMerge>
</filter></svg>
<div class="frame${post.format === "carousel" && !art ? " solo" : ""}">
${body}
<footer>${logo}${counter}</footer>
</div></body></html>`;
}
