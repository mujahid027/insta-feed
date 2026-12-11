# insta-feed

A [Claude Code](https://claude.com/claude-code) skill that makes **one week of ready-to-post Instagram posts** for any business: researched, written and illustrated, with captions ready to paste.

> "make this week's posts for Bloom Coffee, here's their website"

…and you get a folder of finished images in posting order, plus every caption.

![One sample post shown in all four looks](docs/images/looks.png)

## Why

Small businesses know they should post regularly, but never know *what* to post. Agencies and freelancers posting for many clients face the same blank page every week. insta-feed takes that work away. It plans a balanced week, researches real questions buyers ask, writes in the brand's voice and draws every image in code, so nothing needs a designer.

## What it does

- **Learns the business by itself** from a website or a pasted description, asking at most 2 or 3 questions. It remembers each business, so an agency can run many side by side.
- **Mostly not salesy:** about 1 post in 5 is about the product. The rest are topics the buyers care about (a mattress shop posts about sleep, a café about mornings).
- **Three moods**, mixed every week: funny, educational and brand story. Funny can be switched off for serious businesses.
- **Four post types**, never the same two days running: carousels, illustrated scenes, 5-line stories and quote cards.
- **Mostly visual:** at most 15 words on a slide, with the detail in the caption.
- **Honest:** educational posts are based on real articles, and their sources are listed. Brand posts use only facts the business gave.
- **Each business picks its own look:** clean flat, soft 3D, hand-drawn or bold type, plus font, background and corners. Pick from samples drawn for that business, or send screenshots of posts you like and it matches them.
- **Drawn in code, never by AI image generators.** Text is never misspelled, colours stay on-brand, and edits never make images worse. A logo and real product photos are optional.
- **Easy to post:** one folder per week, with images named in posting order (`1-mon-1.png`, `2-tue-1.png`…) and a `captions.md` with every caption ready to copy.
- **Easy to fix:** say "post 3 is too salesy" and it remakes that post from its original plan plus all your feedback, never by patching the last version.

![Product drawings for many kinds of business](docs/images/products.png)

## Install

You need [Claude Code](https://claude.com/claude-code), Node.js 23.6 or newer, and Google Chrome (Chromium or Edge also work).

```sh
git clone https://github.com/mujahid027/insta-feed.git
ln -s "$(pwd)/insta-feed/skills/insta-feed" ~/.claude/skills/insta-feed
```

There are no packages to install: the skill's tools run on Node alone.

## Use

In Claude Code, say something like:

- "make this week's posts for Bloom Coffee, here's their website: …"
- "next week for Bloom Coffee"
- "post 3 is too salesy" or "make the look darker"

Each business gets a folder in `~/insta-feed/` (set `INSTA_FEED_HOME` to change it).

## How it works

`skills/insta-feed/SKILL.md` tells Claude the workflow: Brand Profile, look, research, plan, draw, check, hand over, remake. Small TypeScript tools do the mechanical parts:

- **`checkPlan`** enforces the week's rules (post count, topic mix, moods, formats, words per slide, hashtags, sources) and refuses unsafe drawings.
- **`buildWeek`** renders every slide with headless Chrome (network blocked) at 1080×1350 and writes the hand-over folder.
- **`samples`** draws one post in every look for the Operator to choose from.

`drawing-guide.md` is the illustration vocabulary: palette classes plus ready-made people, rooms and products. `GLOSSARY.md` defines the project's terms (Operator, Brand, Content Plan, Topic, Angle, Format, Look).

## Develop

```sh
npm install      # TypeScript, for type checking only
npm test         # 33 tests; the builder tests render real images through Chrome
npm run typecheck
```

## Not yet

Auto-posting to Instagram, AI-generated pictures, Reels and languages other than English.
