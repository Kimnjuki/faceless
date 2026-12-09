/** P7 welcome sequence — ready to paste into an ESP. Merge tags use [Niche Name] style. */

export type WelcomeEmail = {
  id: number;
  sendTiming: string;
  /** Days after quiz opt-in */
  delayDays: number;
  subject: string;
  previewText: string;
  goal: string;
  ctaLabel: string;
  ctaPath: string;
  body: string[];
};

export const WELCOME_SEQUENCE_SOURCE = "niche-quiz-report";
export const WELCOME_SEQUENCE_NAME = "Faceless Quiz Welcome";
export const WELCOME_MERGE_TAGS = [
  "Niche Name",
  "Niche Rationale",
  "Recommended Platform",
  "Content Idea 1",
] as const;

export const SITE_BASE = "https://contentanonymity.com";

export const welcomeEmailSequence: WelcomeEmail[] = [
  {
    id: 1,
    sendTiming: "Immediate (after quiz report opt-in)",
    delayDays: 0,
    subject: "Your faceless niche matches are ready",
    previewText: "Three niches matched to your interests, time, and privacy preferences.",
    goal: "Deliver the promised niche report immediately",
    ctaLabel: "Open my niche report",
    ctaPath: "/tools/niche-quiz",
    body: [
      "Hi,",
      "Your Niche Finder results are ready.",
      "Based on your answers, we matched you with three faceless-friendly niches that fit your interests, available time, preferred platform, and privacy preferences.",
      "Your top match: [Niche Name]",
      "This niche fits because [one-sentence personalized rationale].",
      "Your report includes: your top three niche matches; why each one fits; effort, monetization potential, and policy-risk context; three content ideas to test first; and a simple 30-day action plan.",
      "One important note: these are starting recommendations, not promises. The best niche is the one you can create for consistently, improve over time, and monetize responsibly.",
      "—The ContentAnonymity Team",
    ],
  },
  {
    id: 2,
    sendTiming: "Day 2",
    delayDays: 2,
    subject: "Which platform should you start on?",
    previewText: "A simple way to choose your first faceless-content platform.",
    goal: "Help the user choose a starting platform",
    ctaLabel: "See your platform plan",
    ctaPath: "/platform-guides",
    body: [
      "Hi,",
      "Now that you have your niche matches, the next decision is where to publish.",
      "Don’t try to grow everywhere at once. Pick one primary platform for the next 30 days, then repurpose your best content elsewhere.",
      "A simple rule: YouTube for searchable explainers; TikTok for fast feedback; Instagram for visual Reels; Pinterest for evergreen visual search; blog/newsletter when you want owned traffic.",
      "For your recommended niche, [Niche Name], start with [Recommended Platform] because [one-sentence rationale].",
      "—The ContentAnonymity Team",
    ],
  },
  {
    id: 3,
    sendTiming: "Day 4",
    delayDays: 4,
    subject: "Make your first faceless video this week",
    previewText: "Use this simple three-part structure to publish without overthinking it.",
    goal: "Help the user create the first piece of content",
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
    sendTiming: "Day 7",
    delayDays: 7,
    subject: "Create anonymously without creating problems",
    previewText: "Privacy, platform rules, and AI use—what to get right early.",
    goal: "Teach privacy and policy safety",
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
    sendTiming: "Day 10",
    delayDays: 10,
    subject: "Turn your niche into a real monetization plan",
    previewText: "Choose one income path before chasing every opportunity.",
    goal: "Move toward monetisation",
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

export const quizIncompleteReengagement = {
  sendTiming: "Day 14 if quiz started but not completed",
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

/** Machine-readable pack for ESP import / Zapier / Make. */
export function buildEspImportPayload() {
  return {
    name: WELCOME_SEQUENCE_NAME,
    triggerSource: WELCOME_SEQUENCE_SOURCE,
    mergeTags: [...WELCOME_MERGE_TAGS],
    emails: welcomeEmailSequence.map((email) => ({
      step: email.id,
      delayDays: email.delayDays,
      sendTiming: email.sendTiming,
      subject: email.subject,
      previewText: email.previewText,
      goal: email.goal,
      cta: {
        label: email.ctaLabel,
        url: `${SITE_BASE}${email.ctaPath}`,
        path: email.ctaPath,
      },
      bodyText: email.body.join("\n\n"),
      bodyHtml: email.body.map((line) => `<p>${line}</p>`).join("\n"),
    })),
    reengagement: {
      delayDays: quizIncompleteReengagement.delayDays,
      sendTiming: quizIncompleteReengagement.sendTiming,
      subject: quizIncompleteReengagement.subject,
      previewText: quizIncompleteReengagement.previewText,
      cta: {
        label: quizIncompleteReengagement.ctaLabel,
        url: `${SITE_BASE}${quizIncompleteReengagement.ctaPath}`,
        path: quizIncompleteReengagement.ctaPath,
      },
      bodyText: quizIncompleteReengagement.body.join("\n\n"),
    },
  };
}
