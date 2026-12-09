/**
 * Server-side mirror of src/config/welcomeEmailSequence.ts for Convex seed/enroll.
 * Keep subjects, delays, and bodies in sync when the ESP pack changes.
 */

export const WELCOME_SEQUENCE_SOURCE = "niche-quiz-report";
export const WELCOME_SEQUENCE_NAME = "Faceless Quiz Welcome";
export const SITE_BASE = "https://contentanonymity.com";

export type WelcomePackEmail = {
  id: number;
  delayDays: number;
  subject: string;
  previewText: string;
  ctaLabel: string;
  ctaPath: string;
  body: string[];
};

export const welcomePackEmails: WelcomePackEmail[] = [
  {
    id: 1,
    delayDays: 0,
    subject: "Your faceless niche matches are ready",
    previewText: "Three niches matched to your interests, time, and privacy preferences.",
    ctaLabel: "Open my niche report",
    ctaPath: "/tools/niche-quiz",
    body: [
      "Hi,",
      "Your Niche Finder results are ready.",
      "Based on your answers, we matched you with three faceless-friendly niches that fit your interests, available time, preferred platform, and privacy preferences.",
      "Your top match: [Niche Name]",
      "This niche fits because [Niche Rationale].",
      "Your report includes: your top three niche matches; why each one fits; effort, monetization potential, and policy-risk context; three content ideas to test first; and a simple 30-day action plan.",
      "One important note: these are starting recommendations, not promises. The best niche is the one you can create for consistently, improve over time, and monetize responsibly.",
      "—The ContentAnonymity Team",
    ],
  },
  {
    id: 2,
    delayDays: 2,
    subject: "Which platform should you start on?",
    previewText: "A simple way to choose your first faceless-content platform.",
    ctaLabel: "See your platform plan",
    ctaPath: "/platform-guides",
    body: [
      "Hi,",
      "Now that you have your niche matches, the next decision is where to publish.",
      "Don’t try to grow everywhere at once. Pick one primary platform for the next 30 days, then repurpose your best content elsewhere.",
      "A simple rule: YouTube for searchable explainers; TikTok for fast feedback; Instagram for visual Reels; Pinterest for evergreen visual search; blog/newsletter when you want owned traffic.",
      "For your recommended niche, [Niche Name], start with [Recommended Platform] because it matches how you said you want to create.",
      "—The ContentAnonymity Team",
    ],
  },
  {
    id: 3,
    delayDays: 4,
    subject: "Make your first faceless video this week",
    previewText: "Use this simple three-part structure to publish without overthinking it.",
    ctaLabel: "Generate my first script",
    ctaPath: "/templates/faceless-youtube-script-template",
    body: [
      "Hi,",
      "Your first piece of content does not need to be perfect. It needs to be useful, publishable, and repeatable.",
      "Try this structure: Hook (one-sentence problem or result) → Value (three practical steps) → Next step (one clear CTA).",
      "For [Niche Name], a strong first idea is: [Content Idea 1].",
      "Use the script template to draft, then edit so it sounds like a clear human guide—not spammy automation.",
      "—The ContentAnonymity Team",
    ],
  },
  {
    id: 4,
    delayDays: 7,
    subject: "Create anonymously without creating problems",
    previewText: "Privacy, platform rules, and AI use—what to get right early.",
    ctaLabel: "Read the anonymous creation guide",
    ctaPath: "/how-to-create-content-anonymously",
    body: [
      "Hi,",
      "Staying private and staying compliant are different goals. You can reduce personal exposure while still following platform rules, payment requirements, and copyright law.",
      "Before scaling, review: identity verification for monetization; AI labelling/disclosure; copyright and music/footage risks; payment and tax requirements; and separating creator vs personal accounts.",
      "Our anonymous-creation guide explains a practical, privacy-first workflow without hype or shortcuts.",
      "—The ContentAnonymity Team",
    ],
  },
  {
    id: 5,
    delayDays: 10,
    subject: "Turn your niche into a real monetization plan",
    previewText: "Choose one income path before chasing every opportunity.",
    ctaLabel: "Estimate my niche potential",
    ctaPath: "/tools/calculator",
    body: [
      "Hi,",
      "Monetization works best when it matches your niche, audience, and production style.",
      "For [Niche Name], consider one primary path first: affiliates for tools you use; digital templates; sponsorships after you have a defined audience; ads where supported; or productized services.",
      "Use the Profitability Calculator to estimate realistic traffic, conversion, and revenue assumptions before committing.",
      "—The ContentAnonymity Team",
    ],
  },
];

export const reengagementPack = {
  delayDays: 14,
  subject: "Your niche matches are still waiting",
  previewText: "Finish the last few questions and get your personalized plan.",
  ctaLabel: "Finish my quiz",
  ctaPath: "/tools/niche-quiz",
  body: [
    "Hi,",
    "You started the Niche Finder Quiz but haven’t finished yet.",
    "Your remaining answers take less than a minute—and then you’ll get three faceless niche matches plus a simple first-30-days plan.",
    "No pressure. If now isn’t the right time, you can unsubscribe or update preferences below.",
  ],
};

export function renderPackBody(
  body: string[],
  fields: {
    nicheName?: string;
    nicheRationale?: string;
    recommendedPlatform?: string;
    contentIdea1?: string;
  },
) {
  const map: Record<string, string> = {
    "[Niche Name]": fields.nicheName || "your top niche match",
    "[Niche Rationale]": fields.nicheRationale || "it fits your time, privacy preference, and interests",
    "[one-sentence personalized rationale]":
      fields.nicheRationale || "it fits your time, privacy preference, and interests",
    "[Recommended Platform]": fields.recommendedPlatform || "your preferred platform",
    "[Content Idea 1]": fields.contentIdea1 || "a short beginner explainer in your niche",
  };
  return body
    .map((line) => {
      let out = line;
      for (const [token, value] of Object.entries(map)) {
        out = out.split(token).join(value);
      }
      return out;
    })
    .join("\n\n");
}
