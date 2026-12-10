import type { BrandProfile, ContentPlan, PlannedPost } from "../src/types.ts";

export const brand = (over: Partial<BrandProfile> = {}): BrandProfile => ({
  name: "Dreamy Mattress",
  slug: "dreamy-mattress",
  sells: "Memory foam mattresses",
  buyers: "Busy adults with back pain",
  voice: "Warm, simple, a little cheeky",
  colours: { background: "#F4EFE6", ink: "#1F2A44", accent: "#E07A5F" },
  angleMix: { funny: 2, educational: 2, "brand-story": 1 },
  facts: ["Made in Pune since 2015", "100-night trial"],
  ...over,
});

const art = '<svg viewBox="0 0 800 600"><circle class="ink" cx="400" cy="300" r="120"/></svg>';

export const post = (over: Partial<PlannedPost> = {}): PlannedPost => ({
  day: "Mon",
  topic: "adjacent",
  angle: "funny",
  format: "illustrated-scene",
  title: "The 3am pillow flip",
  brief: "Relatable joke about flipping your pillow to the cold side.",
  slides: [{ text: "Me at 3am, flipping my pillow for the 9th time.", art }],
  caption: "Cold side of the pillow supremacy. Who else?",
  hashtags: ["#sleep", "#3amthoughts"],
  sources: [],
  ...over,
});

export const goodPlan = (): ContentPlan => ({
  brand: "dreamy-mattress",
  weekOf: "2026-12-14",
  posts: [
    post(),
    post({
      day: "Tue",
      angle: "educational",
      format: "carousel",
      title: "Why you wake up stiff",
      brief: "Explain morning back stiffness and simple fixes.",
      slides: [
        { text: "Waking up stiff? It might not be age.", art },
        { text: "Your spine wants to stay in a straight line all night." },
        { text: "Too soft and you sink. Too firm and your hips float.", art },
        { text: "Try a pillow under your knees tonight." },
      ],
      caption: "Save this for tonight.",
      hashtags: ["#backpain", "#sleeptips", "#morningroutine"],
      sources: ["https://example.org/sleep-posture"],
    }),
    post({
      day: "Wed",
      topic: "product",
      angle: "brand-story",
      format: "text-story",
      title: "How we started",
      brief: "Founding story from the Brand Profile facts.",
      slides: [
        {
          text: "2015. A tiny workshop in Pune.\nOne bad mattress too many.\nWe built our own.\nFriends asked for one.\nNow we make yours.",
        },
      ],
      caption: "Made in Pune since 2015.",
      hashtags: ["#madeinindia"],
    }),
    post({
      day: "Thu",
      angle: "educational",
      format: "quote-card",
      title: "Room temperature",
      brief: "Ideal bedroom temperature tip.",
      slides: [{ text: "A cooler room helps you fall asleep faster." }],
      caption: "Turn it down a notch tonight.",
      hashtags: ["#sleeptips"],
      sources: ["https://example.org/sleep-temperature"],
    }),
    post({ day: "Fri", title: "Alarm snooze", brief: "Snooze button joke." }),
  ],
});
