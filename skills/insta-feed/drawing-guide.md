# Drawing guide: clean flat

Every illustration is one inline `<svg>` you write by hand. The house style is **clean flat**: smooth filled shapes, no outlines, soft colour blocks, simple friendly people. Think a polished app's onboarding screens, not a doodle.

## The rules that make it look premium

1. **No outlines.** Shapes are filled, never stroked. The only lines allowed are faces, small folds and motion marks, using the `line` classes.
2. **Build in layers, back to front:** background, big soft background shapes, floor, furniture, people, small details.
3. **Shade with a second shape, not effects.** A darker shape (`accent-dark`, `skin-shade`, `shadow`) peeking out behind or beside the main one gives depth. No gradients, no blur.
4. **Round everything.** Use `rx` on rects and smooth curves. Nothing sharp, nothing wobbly.
5. **Few colours.** Mostly the Brand palette below. One accent-coloured hero object per scene (the blanket, the mattress, the shirt) so the eye knows where to look.
6. **Fill the canvas.** Start with a full-size background rect and keep the subject big, with about 40 units of margin.
7. **One idea per drawing.** If a scene needs more than about 5 objects, cut some.
8. **No text in drawings** except tiny labels (a clock reading `3:00`).

## Palette classes

The page colours these from the Brand Profile, so drawings stay on-Brand for every client. Use classes, not hex colours.

| class                                              | use for                                                  |
| -------------------------------------------------- | -------------------------------------------------------- |
| `accent`                                           | the hero object                                          |
| `accent-dark`                                      | its shade side, folds, sleeves                           |
| `accent-light`                                     | highlights on the hero object                            |
| `accent-mist`                                      | big background shapes, rugs, floor                       |
| `accent-pale`                                      | the background itself (the card colour)                  |
| `white`, `paper`                                   | sheets, pillows, walls, mugs                             |
| `ink`                                              | dark furniture, trousers, eyes                           |
| `ink-soft`, `mist`                                 | greys: pyjamas, shoes, metal                             |
| `shadow`                                           | soft ground shadows (dark at 10%)                        |
| `skin` + `skin-shade`, `skin-dark` + `skin-dark-shade` | faces and hands, with their shade                    |
| `hair`, `hair-brown`, `hair-grey`                  | hair                                                     |
| `blush`                                            | cheeks                                                   |
| `line`, `line-soft`, `line-accent` (+ `thick`)     | the only strokes: eyes, mouths, folds, shiver marks      |

Vary skin and hair across a week; don't make everyone the same.

## Canvas sizes

Match the viewBox to the space so the drawing fills its card:

| where                                     | viewBox       |
| ----------------------------------------- | ------------- |
| illustrated-scene                         | `0 0 800 820` |
| carousel, first slide (under a headline)  | `0 0 800 640` |
| carousel, later slides                    | `0 0 800 690` |
| text-story or quote-card (small spot)     | `0 0 800 270` |

## Not allowed (the checker refuses these)

`<script>`, `<style>`, `<foreignObject>`, `<image>`, `<use>`, `<a>`, `on…=` handlers, any `href` or `src`, and any `url()` except `url(#id)`. One `<svg>` per slide. Real product photos go in a slide's `photo` field, never inside a drawing.

## Pieces to build from

Copy these, then move them (`transform="translate(x y)"`), resize them (`scale(…)`) and recolour them with the classes above. Coordinates assume the 800-wide canvas.

To fit a piece into a smaller canvas, wrap it in a group that scales it down and moves it into view. Work out where its edges land, then check the image. The mug below spans x 300 to 545 and y 200 to 510, so for a small spot (`0 0 800 270`):

```svg
<rect width="800" height="270" class="accent-pale"/>
<g transform="translate(160 -95) scale(.6)"> …mug… </g>
```

Scaled by 0.6 and moved, it lands at x 340 to 487 and y 25 to 211: inside the canvas, centred.

### Background

```svg
<rect width="800" height="820" class="accent-pale"/>
<circle cx="690" cy="110" r="150" class="accent-mist"/>
<circle cx="90" cy="760" r="190" class="accent-mist"/>
```

### Person standing, facing you (feet at y 760)

```svg
<ellipse cx="400" cy="764" rx="120" ry="16" class="shadow"/>
<rect x="362" y="560" width="34" height="196" rx="17" class="ink"/>
<rect x="404" y="560" width="34" height="196" rx="17" class="ink"/>
<rect x="346" y="740" width="54" height="24" rx="12" class="ink-soft"/>
<rect x="400" y="740" width="54" height="24" rx="12" class="ink-soft"/>
<rect x="300" y="408" width="38" height="170" rx="19" class="accent-dark"/>
<rect x="462" y="408" width="38" height="170" rx="19" class="accent-dark"/>
<circle cx="319" cy="584" r="21" class="skin"/>
<circle cx="481" cy="584" r="21" class="skin"/>
<path d="M326 430 C326 400 352 384 400 384 C448 384 474 400 474 430 L474 584 L326 584 Z" class="accent"/>
<rect x="386" y="352" width="28" height="44" rx="10" class="skin-shade"/>
<circle cx="400" cy="304" r="60" class="skin"/>
<path d="M340 300 C336 250 372 232 402 232 C440 232 464 258 460 300 C446 276 414 268 384 274 C364 278 350 288 340 300 Z" class="hair"/>
<circle cx="380" cy="312" r="6" class="ink"/>
<circle cx="420" cy="312" r="6" class="ink"/>
<path d="M386 336 q14 12 28 0" class="line"/>
<circle cx="364" cy="330" r="9" class="blush"/>
<circle cx="436" cy="330" r="9" class="blush"/>
```

Expressions: happy `q14 12 28 0`; worried mouth `M386 340 q7 -6 14 0 q7 6 14 0` with brows `M368 294 l16 -5 M432 294 l-16 -5`; asleep eyes `M372 312 q8 7 16 0 M412 312 q8 7 16 0`; surprised mouth `<ellipse cx="400" cy="340" rx="9" ry="12" class="ink"/>`.

### Bed seen from above, with someone asleep under the blanket

```svg
<rect x="172" y="96" width="480" height="680" rx="34" class="shadow"/>
<rect x="140" y="58" width="520" height="74" rx="26" class="ink"/>
<rect x="160" y="100" width="480" height="660" rx="30" class="white"/>
<rect x="188" y="128" width="196" height="112" rx="44" class="mist"/>
<rect x="416" y="128" width="196" height="112" rx="44" class="mist"/>
<rect x="176" y="300" width="448" height="440" rx="30" class="accent-dark"/>
<rect x="176" y="290" width="448" height="430" rx="30" class="accent"/>
<rect x="176" y="290" width="448" height="50" rx="25" class="accent-light"/>
<circle cx="286" cy="222" r="52" class="skin"/>
<path d="M234 214 C234 172 266 158 288 158 C322 158 340 182 338 214 C324 196 298 190 270 198 C256 202 242 208 234 214 Z" class="hair"/>
<path d="M262 228 q9 8 18 0 M294 228 q9 8 18 0" class="line"/>
```

### Bed from the side

```svg
<ellipse cx="400" cy="640" rx="320" ry="22" class="shadow"/>
<rect x="96" y="330" width="44" height="310" rx="22" class="ink"/>
<rect x="110" y="520" width="590" height="96" rx="24" class="ink"/>
<rect x="128" y="440" width="560" height="96" rx="32" class="white"/>
<rect x="150" y="404" width="150" height="60" rx="30" class="mist"/>
<path d="M260 440 C320 400 560 396 688 430 L688 520 L260 520 Z" class="accent"/>
<path d="M260 500 L688 500 L688 520 L260 520 Z" class="accent-dark"/>
<rect x="128" y="606" width="20" height="40" rx="8" class="ink"/>
<rect x="668" y="606" width="20" height="40" rx="8" class="ink"/>
```

### The mattress, cut open to show its layers (for Product Posts)

```svg
<ellipse cx="400" cy="610" rx="300" ry="24" class="shadow"/>
<rect x="110" y="520" width="580" height="80" rx="20" class="accent-dark"/>
<rect x="110" y="430" width="580" height="100" rx="16" class="mist"/>
<g class="ink-soft"><rect x="150" y="452" width="30" height="58" rx="15"/><rect x="210" y="452" width="30" height="58" rx="15"/><rect x="270" y="452" width="30" height="58" rx="15"/><rect x="330" y="452" width="30" height="58" rx="15"/><rect x="390" y="452" width="30" height="58" rx="15"/><rect x="450" y="452" width="30" height="58" rx="15"/><rect x="510" y="452" width="30" height="58" rx="15"/><rect x="570" y="452" width="30" height="58" rx="15"/><rect x="630" y="452" width="30" height="58" rx="15"/></g>
<rect x="110" y="356" width="580" height="84" rx="16" class="accent-light"/>
<rect x="110" y="300" width="580" height="66" rx="24" class="white"/>
<path d="M150 334 h500" class="line-soft"/>
```

Top to bottom: quilted cover, comfort foam, pocket springs, base. Relabel the layers to match what the Brand actually sells (only from its facts).

### Small objects

Window at night:

```svg
<rect x="560" y="120" width="170" height="190" rx="20" class="ink"/>
<rect x="574" y="134" width="142" height="162" rx="12" class="accent-dark"/>
<circle cx="668" cy="190" r="28" class="white"/>
<circle cx="680" cy="182" r="24" class="accent-dark"/>
```

Plant:

```svg
<path d="M640 640 h80 l-10 110 h-60 z" class="white"/>
<ellipse cx="660" cy="600" rx="26" ry="60" transform="rotate(-20 660 600)" class="accent-dark"/>
<ellipse cx="700" cy="590" rx="26" ry="66" transform="rotate(18 700 590)" class="accent"/>
```

Mug:

```svg
<path d="M300 300 h200 v150 a60 60 0 0 1 -60 60 h-80 a60 60 0 0 1 -60 -60z" class="white"/>
<path d="M500 330 a45 45 0 0 1 0 90" class="line-soft thick"/>
<path d="M350 260 q-20 -30 0 -60 M400 260 q-20 -30 0 -60 M450 260 q-20 -30 0 -60" class="line-soft"/>
```

Phone:

```svg
<rect x="330" y="180" width="140" height="250" rx="24" class="ink"/>
<rect x="344" y="200" width="112" height="210" rx="12" class="accent-light"/>
```

Alarm clock:

```svg
<circle cx="400" cy="360" r="130" class="accent-dark"/>
<circle cx="400" cy="352" r="130" class="accent"/>
<circle cx="400" cy="352" r="100" class="white"/>
<path d="M400 352 v-60 M400 352 l42 28" class="line thick"/>
<circle cx="300" cy="236" r="40" class="accent-dark"/>
<circle cx="500" cy="236" r="40" class="accent-dark"/>
```

Shiver or motion marks: `<path d="M424 330 q-10 10 0 20 q10 10 0 20" class="line-soft"/>`.

## Before handing over

Open every image and look at it. Redraw anything cramped, tiny, off-centre, or where shapes collide or float. If a person looks odd, simplify: fewer parts, bigger shapes.
