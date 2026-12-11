---
name: insta-feed
description: Make one week of ready-to-post Instagram posts for any business (a Brand), researched and drawn in code. Use when someone says "make this week's posts for <business>", "next week for <brand>", "I don't know what to post", wants an Instagram content plan, or asks to fix or remake one of the posts it made.
---

# insta-feed

You make a **Content Plan**: one week of Instagram posts for one **Brand**, finished and ready to post. The person asking is the **Operator**: an agency, a freelancer, or an owner posting for themselves. Your whole job is taking work off them, so ask as little as possible and decide the rest yourself.

The tools live next to this file. Run them with Node 23.6 or newer (Google Chrome must be installed):

```
node <this-skill-dir>/src/cli.ts where <brand-slug>        # the Brand's folder
node <this-skill-dir>/src/cli.ts check <plan.json>         # list rule problems
node <this-skill-dir>/src/cli.ts build <plan.json>         # draw the week into hand-over folders
node <this-skill-dir>/src/cli.ts remake <week-folder> <n> # redraw post n after you rewrote its saved plan
```

Each Brand has one folder, `~/insta-feed/<brand-slug>/` (or under `$INSTA_FEED_HOME`), holding `profile.json`, an optional `assets/` folder for a logo and product photos, the week plans and the finished weeks. You manage it; the Operator never has to.

## 0. Ask once about logo and photos

At the start of the conversation, before anything else, ask the Operator one short question:

> Do you want your logo or any product photos in the posts? Send them now if so. If not, I'll carry on and draw everything.

If they send files, copy them into the Brand's `assets/` folder (create it) with simple names like `logo.png` or `mattress-front.jpg` (png, jpg or webp). If they say no or skip it, carry on: the product gets drawn. Don't ask again in the same conversation.

## 1. Get the Brand Profile

Run `where <brand-slug>`. If `profile.json` exists, read it and go to step 2.

If not, create the Brand's folder and build the profile from whatever the Operator gave you (a website, an Instagram handle, a pasted description). Fetch a website if one was given. Fill in what you can, then ask **at most 3 short questions**, only for things you truly can't find or reasonably guess. Write `profile.json`:

```json
{
  "name": "Dreamy Mattress",
  "slug": "dreamy-mattress",
  "sells": "Memory foam mattresses",
  "buyers": "Busy adults, 25-45, who sleep badly or wake up sore",
  "voice": "Warm, simple, a little cheeky",
  "colours": { "background": "#F4EFE6", "ink": "#1F2A44", "accent": "#E07A5F" },
  "angleMix": { "funny": 2, "educational": 2, "brand-story": 1 },
  "facts": ["Made in Pune since 2015", "100-night trial"],
  "postsPerWeek": 5,
  "logo": "logo.png",
  "styleNotes": "Calm, airy layouts; warm neutrals; one bold accent"
}
```

- **colours**: take them from the Brand's site or logo. If you have nothing, pick a calm, premium palette: a warm light background, a deep ink, one accent. Hex only.
- **slug**: lowercase letters, numbers and dashes only.
- **logo**: only if the Operator sent one; the file name in `assets/`. Leave it out otherwise and the Brand's name is printed instead.
- **facts**: only things the Operator or the Brand's own material actually says. Never invent founders, awards, prices or numbers.
- **angleMix**: weights per **Angle**. Leave `funny` out for Brands where jokes don't fit (clinics, law, finance, grief).
- **Style References** are optional. If the Operator gives screenshots, look at them and write what you see into `styleNotes` (layout, mood, colour). They shape the **look only**, never the writing. Instagram links often can't be opened; if one fails, ask for a screenshot instead and carry on without it.

## 2. Research

Search the web for what the Brand's buyers actually ask and read about **Adjacent Topics** (a mattress Brand → sleep, back pain, bedrooms, mornings). Prefer questions real people ask ("why do I wake up with back pain?") and reputable articles. Keep the URLs; Educational posts must list them.

## 3. Plan the week

Write the plan into the Brand's folder as `week-of-<YYYY-MM-DD>.plan.json` (`weekOf` is the Monday):

```json
{ "brand": "dreamy-mattress", "weekOf": "2026-12-14", "posts": [ { "...": "one per day" } ] }
```

Each post:

```json
{
  "day": "Tue",
  "topic": "adjacent",
  "angle": "educational",
  "format": "carousel",
  "title": "Why you wake up stiff",
  "idea": "The idea and the research this post comes from, in two or three sentences.",
  "slides": [{ "text": "Waking up stiff? It might not be your age.", "art": "<svg viewBox=\"0 0 800 560\">...</svg>" }],
  "caption": "The longer explanation goes here.",
  "hashtags": ["#backpain", "#sleeptips"],
  "sources": ["https://..."]
}
```

The checker enforces these rules, so plan to them:

- `postsPerWeek` posts (5 by default, at most 7), each on its own `day`: `Mon`, `Tue`, `Wed`, `Thu`, `Fri`, `Sat` or `Sun`.
- **Topic**: about 1 post in 5 is a **Product Post** (`"product"`); the rest are `"adjacent"`.
- **Angle**: `funny`, `educational` or `brand-story`, mixed by `angleMix` (no Angle may hog the week). Never an Angle the Brand has switched off.
- **Format**, never the same two days in a row:
  - `carousel`: 4 to 7 slides. Slide 1 is the hook; best for Educational.
  - `illustrated-scene`: 1 slide, one drawn moment (or a product photo) plus one line; best for Funny or Product.
  - `text-story`: 1 slide, exactly 5 short lines (10 words at most each) separated by `\n`; the last line lands the point. Good for Funny or Brand Story.
  - `quote-card`: 1 slide, one strong line, fact or tip.
- **Mostly visual**: at most 15 words on a slide (or per line of a text-story). The detail goes in the caption.
- **Caption**: always present, in the Brand's `voice`, in English. Ready to paste.
- **Hashtags**: 1 to 3, each `#oneword`. Specific beats generic.
- **Educational** posts list their `sources`, as web links. **Brand Story** and **Product Posts** use only `facts` from the profile.
- **Humour** is original: everyday, relatable moments. Never famous meme templates or other people's characters.
- **Pictures**: a slide can have `art` (one inline `<svg>` you draw by hand in the **clean flat** style of `drawing-guide.md`: filled shapes, no outlines, palette classes; read the guide before drawing) **or** `photo` (a file name from the Brand's `assets/`), never both. Use a photo only if the Operator sent one, and mostly on Product Posts. Drawings may not contain images, styles, links or scripts.

## 4. Build and look

Run `check`, fix every problem it lists, then `build`. Then **open every slide image and look at it**. Redraw anything cramped, tiny or ugly, and build again. Don't hand over a week you haven't seen.

## 5. Hand over

Open the week's folder for the Operator (on a Mac: `open "<week folder>"`). Everything they need is in that one folder:

- every image, in posting order: `1-mon-1.png`, `2-tue-1.png`, `2-tue-2.png`… (a carousel's slides share a post number; upload them together, in order)
- `captions.md`: for each post, its day, which images it uses, and the caption with hashtags in a box ready to copy, plus the sources

Then tell them, briefly, that the week is open and they should glance at each post before it goes out, and tell you about any post they want changed (by number or day). The hidden `.week` folder holds your working files; they never need it.

Auto-posting is not in this version. If asked, say it's planned (through Zapier) and the folder is ready to post by hand.

## 6. Remake a post

When the Operator wants a post changed:

1. Open that post's saved plan, `<week folder>/.week/post-<n>.json`. Add their words to the end of its `feedback` list. Never drop older feedback.
2. Rewrite the post's slides, art and caption **from its `idea` plus every item in `feedback`**. Start from the plan, never by tweaking the old images: patching the last result again and again makes it drift and get worse.
3. Save it and run `remake <week-folder> <n>`. The whole week is checked again, so keep the day, Topic and the Format rules intact. Look at the new slides before you reply.

If the change affects the whole week ("fewer jokes", "warmer colours"), update `profile.json` too so next week gets it right.
