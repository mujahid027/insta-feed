# Spec: insta-feed

Status: ready-for-agent

Agreed with the user in a design interview on 2026-12-11. Terms are defined in `GLOSSARY.md`.

## What it is

A Claude skill, `insta-feed`, that makes one week of ready-to-post Instagram posts (a Content Plan) for one Brand. It's run by an Operator: an agency, a freelancer, or an owner posting for themselves. Goal: take work off the Operator. Ask as little as possible.

## Requirements

1. Getting started is one sentence ("make this week's posts for Dreamy Mattress, here's their website"). The first time, the skill builds the Brand Profile itself from whatever was pasted, asking at most 2 to 3 questions only for things it can't find. After that, "next week for <brand>" is enough.
2. The Operator never manages folders. The tool stores Brand Profiles and output itself.
3. Brand Profile: what it sells, who buys, voice, colours, logo, Angle mix, facts, Style References. One per Brand; an agency can run many Brands.
3a. At the start of the conversation the skill asks once whether the Operator wants a logo or product photos in the posts. If they send them, they're used; if not, the skill carries on and draws everything. (Added 2026-12-11 after review.)
4. Style References: screenshots or Instagram account links. They shape the look only, never the writing. Instagram links may not be readable; then ask for screenshots.
5. English only.
6. Research: real buyer questions and articles from the web.
7. Content Plan: 5 posts a week by default, changeable per Brand.
8. Topic: about 1 Product Post to 4 Adjacent Topics.
9. Angle: Funny, Educational or Brand Story. Default mix per Brand; a Brand can switch Funny off.
10. Format rotates, no two days in a row the same: Carousel (4 to 7 slides), Illustrated Scene, Text Story (5 short lines), Quote Card.
11. Mostly visual: short slide text (about 15 words max); detail goes in the caption.
12. Images are drawn in code (never AI-generated) in one shared drawing vocabulary: filled shapes, no outlines, palette classes. Each Brand has its own **Look** (style: clean-flat, soft-3d, hand-drawn or bold-type; font; background; corners), chosen by the Operator from samples drawn for that Brand, or matched to their Style References. (Changed 2026-12-11: a single house style suited only the first client; the tool must fit any business.) Drawing pieces cover many kinds of product, not one.
13. No made-up facts: Brand Story and Product Posts use only Brand Profile facts. Educational posts are based on the research, with sources in the hand-over notes.
14. Humour is original; no famous meme templates.
15. Hand-over: one folder per week holding every image (1080x1350) in posting order (`1-mon-1.png`, `2-tue-1.png`...) and one `captions.md` with each post's day, images, ready-to-paste caption with 1 to 3 hashtags, and sources. The skill opens the folder when done. (Changed 2026-12-11: one folder per post made images hard to find.)
16. One approval step: the Operator reviews finished posts.
17. Fixing a post: the Operator says what's wrong; the skill remakes the post from its plan plus all feedback so far, never by editing the old image.
18. Not in version 1: auto-posting (version 2, through Zapier), AI pictures, Reels, other languages.

## Testing

Tests at two agreed seams: the plan checker (rules) and the week builder (folders and real images via Chrome).
