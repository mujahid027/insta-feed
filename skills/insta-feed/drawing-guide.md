# Drawing guide

Every illustration is one inline `<svg>` you write by hand. The slide page styles it, so keep the markup plain.

## House style

Simple, premium, hand-drawn: thick round ink lines, a few flat fills, lots of air. Think a children's book drawn by a designer. One idea per drawing. The page adds a slight wobble to every line, so draw clean geometry and let the wobble make it feel sketched.

- No text inside drawings except tiny labels (a clock reading `3:00`, `z z`). Slide text does the talking.
- Faces: a circle head, two short curved lines for eyes, one curve for the mouth. Bodies are rounded shapes, not stick lines, unless it's a quick gesture.
- Fill at most two or three shapes with `accent`; everything else is `paper` or unfilled.

## The classes the page understands

Lines default to the Brand's ink colour, 6px wide, round ends, no fill. Add a class to change that:

| class       | effect                                    |
| ----------- | ----------------------------------------- |
| `paper`     | filled with the background colour         |
| `accent`    | filled with the Brand's accent colour     |
| `soft`      | filled with a pale tint of the accent     |
| `ink`       | filled solid ink (eyes, small dots, text) |
| `no-stroke` | no outline                                |
| `thin`      | 3px line instead of 6px                   |

Combine them: `class="soft no-stroke"`. Never hard-code colours. That keeps every drawing on-Brand.

## Canvas sizes

Match the viewBox to the space, or the drawing floats small in a big box:

| where                                  | viewBox         |
| -------------------------------------- | --------------- |
| illustrated-scene                      | `0 0 800 840`   |
| carousel slide (with a short headline) | `0 0 800 560`   |
| text-story or quote-card (small spot)  | `0 0 800 300`   |

Fill most of the canvas: keep about 40 units of margin and no more.

## Not allowed (the checker refuses these)

`<script>`, `<style>`, `<foreignObject>`, `<image>`, `<use>`, `<a>`, `on…=` handlers, any `href` or `src`, and any `url()` except `url(#id)` pointing inside the drawing. One `<svg>` per slide. Everything is drawn, nothing is loaded. Real product photos go in a slide's `photo` field instead, never inside a drawing.

## Snippets to start from

Person sleeping, head on pillow:

```svg
<ellipse cx="220" cy="320" rx="90" ry="42" class="paper"/>
<circle cx="230" cy="285" r="42" class="paper"/>
<path d="M212 282 q8 6 16 0 M240 282 q8 6 16 0"/>
<path d="M228 300 q6 4 12 0"/>
```

Bed with blanket:

```svg
<path d="M90 430 h620 v60 M90 360 v130"/>
<rect x="110" y="330" width="590" height="100" rx="30" class="paper"/>
<path d="M300 340 c60 -40 260 -50 390 -10 v70 h-390z" class="accent"/>
```

Crescent moon on a soft glow:

```svg
<circle class="soft no-stroke" cx="640" cy="120" r="70"/>
<path d="M640 60 a60 60 0 1 0 50 95 a48 48 0 1 1 -50 -95z" class="paper"/>
```

Steaming mug:

```svg
<path d="M300 300 h200 v150 a60 60 0 0 1 -60 60 h-80 a60 60 0 0 1 -60 -60z" class="paper"/>
<path d="M500 330 a45 45 0 0 1 0 90"/>
<path d="M350 260 q-20 -30 0 -60 M400 260 q-20 -30 0 -60 M450 260 q-20 -30 0 -60" class="thin"/>
```

Phone glowing in the dark:

```svg
<rect x="330" y="180" width="140" height="250" rx="24" class="paper"/>
<rect x="348" y="205" width="104" height="190" rx="8" class="soft no-stroke"/>
<path d="M300 170 l-30 -30 M500 170 l30 -30 M400 150 v-40" class="thin"/>
```

## Before handing over

Open every slide image and look at it. Redraw anything that's cramped, tiny, off-centre, or where shapes collide. A quick check catches what the rules can't.
