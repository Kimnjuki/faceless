/**
 * P5 quality-gate enrichments for niche detail pages.
 * Builds unique checklist / FAQ / privacy / internal-link blocks from niche fields
 * so top core niches (and others) meet the “not just a name swapped into a template” bar.
 */

export type NicheEnrichmentInput = {
  slug?: string;
  nicheName: string;
  categoryName?: string;
  difficultyLevel?: string;
  competitionLevel?: string;
  primaryContentFocus?: string;
  targetAudience?: string;
  monetizationStrategies?: string[];
  risks?: string[];
  requiredTools?: string[];
  bestAiTools?: string[];
  contentIdeas?: Array<{ contentTitle?: string; contentFormat?: string }>;
  timeToMonetization?: string;
};

export type NicheEnrichment = {
  lastReviewed: string;
  privacyFit: string;
  starterChecklist: string[];
  weekOnePlan: string[];
  faq: Array<{ question: string; answer: string }>;
  relatedLinks: Array<{ href: string; label: string }>;
  qualitySummary: string;
};

const LAST_REVIEWED = "2026-12-09";

function categoryPrivacyNote(category?: string): string {
  const c = (category ?? "").toLowerCase();
  if (c.includes("finance") || c.includes("wealth")) {
    return "High privacy fit for animated/VO explainers—add “not financial advice” disclaimers and avoid guaranteed-return claims.";
  }
  if (c.includes("health") || c.includes("wellness")) {
    return "Stay educational; avoid medical claims. Faceless demos and checklists work well when you cite general lifestyle guidance only.";
  }
  if (c.includes("tech") || c.includes("productivity") || c.includes("business")) {
    return "Excellent faceless fit via screen recordings and tool walkthroughs. Disclose affiliates; don’t invent performance claims.";
  }
  if (c.includes("lifestyle") || c.includes("entertainment") || c.includes("hobby")) {
    return "Use stock/B-roll and text-led formats; keep personal location and workplace out of frames and captions.";
  }
  return "Faceless formats (VO, screen, B-roll, text) usually fit. Prefer a brand pen name and separate creator accounts—see the anonymity pillar.";
}

export function buildNicheEnrichment(n: NicheEnrichmentInput): NicheEnrichment {
  const name = n.nicheName;
  const difficulty = n.difficultyLevel ?? "medium";
  const competition = n.competitionLevel ?? "medium";
  const focus = n.primaryContentFocus || "practical, searchable explainers";
  const audience = n.targetAudience || "faceless creators testing this topic";
  const ideas = (n.contentIdeas ?? [])
    .map((i) => i.contentTitle)
    .filter(Boolean)
    .slice(0, 3) as string[];
  const monetization = (n.monetizationStrategies ?? []).slice(0, 3);
  const tools = [...(n.requiredTools ?? []).slice(0, 2), ...(n.bestAiTools ?? []).slice(0, 2)].filter(
    Boolean,
  );
  const topRisk = n.risks?.[0];

  const starterChecklist = [
    `Confirm ${name} matches your weekly time and privacy preference (quiz + Anonymity Ladder).`,
    `Write 3 titles aimed at ${audience.split(".")[0]}.`,
    `Pick one format for week one: ${ideas[0] ? `start with “${ideas[0]}”` : focus}.`,
    `Assemble a minimal stack${tools.length ? `: ${tools.join(", ")}` : " (VO + editor + captions)"}.`,
    `Draft disclosures for affiliates/AI if you use them; re-read platform rules.`,
    `Publish 3 pilot pieces before buying more tools.`,
    `Review retention; keep or pivot using the Niche Database comparison view.`,
  ];

  const weekOnePlan =
    ideas.length > 0
      ? ideas.map((title, i) => `Day ${i * 2 + 1}–${i * 2 + 2}: Produce and publish “${title}”.`)
      : [
          `Day 1–2: Outline a beginner explainer on ${focus}.`,
          `Day 3–4: Record/edit a faceless draft (VO or screen).`,
          `Day 5–7: Publish, collect feedback, note what to improve.`,
        ];

  const faq = [
    {
      question: `Is ${name} good for faceless creators?`,
      answer: `Yes for many workflows. Difficulty is ${difficulty} with ${competition} competition. Focus on ${focus}. ${categoryPrivacyNote(n.categoryName)}`,
    },
    {
      question: `How should I monetize ${name} at first?`,
      answer: monetization.length
        ? `Start with one path—commonly ${monetization.join("; ")}. Model assumptions in the Profitability Calculator before scaling spend. Timeline context: ${n.timeToMonetization || "varies by consistency and platform"}.`
        : `Pick one path (affiliates, digital products, or ads) after a small content test. Use the Profitability Calculator with conservative traffic assumptions.`,
    },
    {
      question: `What is the biggest risk in ${name}?`,
      answer: topRisk
        ? `${topRisk} Also review the Faceless & AI Policy Watch before scaling AI-assisted volume.`
        : `Policy, copyright, and thin-content risk if you scale templates without original value. Read the Policy Watch hub and stay disclosure-ready.`,
    },
  ];

  const relatedLinks = [
    { href: "/tools/niche-quiz", label: "Niche Finder Quiz" },
    { href: "/tools/calculator", label: "Profitability Calculator" },
    { href: "/how-to-create-content-anonymously", label: "How to Create Content Anonymously" },
    { href: "/resources/100-faceless-content-niches", label: "100+ Faceless Niches guide" },
    { href: "/guides/faceless-ai-policy-watch", label: "Faceless & AI Policy Watch" },
    { href: "/resources/niches", label: "Full Niche Database" },
  ];

  const qualitySummary = `${name} enrichment includes a 7-step starter checklist, week-one publishing plan, privacy fit notes, monetization context, and six internal next-step links. Last reviewed ${LAST_REVIEWED}. Scores are heuristics—not income guarantees.`;

  return {
    lastReviewed: LAST_REVIEWED,
    privacyFit: categoryPrivacyNote(n.categoryName),
    starterChecklist,
    weekOnePlan,
    faq,
    relatedLinks,
    qualitySummary,
  };
}
