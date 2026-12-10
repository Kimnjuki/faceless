/**
 * T1.1 — Build-time prerender for crawlable HTML.
 *
 * Fetches published articles, platform guides, and niches from Convex via
 * ConvexHttpClient, then writes dist/<route>/index.html with:
 *   - route-specific <title>, meta description, canonical, OG/Twitter
 *   - semantic body inside #root (h1, copy, crawlable <a href> links)
 *
 * React then client-renders over the static shell (see main.tsx data-prerender-static).
 *
 * Usage (after vite build):
 *   node scripts/prerender-routes.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../convex/_generated/api.js';
import { relatedPathsFor } from './seo-clusters.mjs';
import { nichePublicSlug, isOpaqueNicheParam, VALID_NICHE_SLUG_RE } from './niche-slug.mjs';
import { linkOpportunitiesForText } from './internal-link-opps.mjs';
import { buildNicheEnrichment, nicheFaqJsonLd } from './niche-enrichment.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
dotenv.config({ path: path.join(root, '.env.local') });
dotenv.config({ path: path.join(root, '.env') });

const SITE = 'https://contentanonymity.com';
const dist = path.join(root, 'dist');
const sitemapPath = path.join(root, 'public', 'sitemap.xml');

const VALID_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const AUTO_GUIDE_SLUG_RE = /^guide-\d+-[a-z0-9]+$/;
/** Thin / placeholder blog stubs — never prerender or sitemap (see convex/lib/contentQuality). */
const EXCLUDED_ARTICLE_SLUGS = new Set([
  'workflows',
  'anonymity',
  'faceless-youtube-channel-guide-2026',
]);
const MIN_ARTICLE_WORDS = 400;

function countArticleWords(content) {
  const extract = (value, depth = 0) => {
    if (value == null || depth > 8) return '';
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) return '';
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try {
          return extract(JSON.parse(trimmed), depth + 1);
        } catch {
          /* plain */
        }
      }
      return trimmed.replace(/<[^>]+>/g, ' ');
    }
    if (Array.isArray(value)) return value.map((v) => extract(v, depth + 1)).join(' ');
    if (typeof value === 'object') {
      return Object.values(value)
        .map((v) => extract(v, depth + 1))
        .join(' ');
    }
    return String(value);
  };
  const text = extract(content).replace(/\s+/g, ' ').trim();
  return text ? text.split(/\s+/).length : 0;
}

/** Placeholder / thin routes — noindex until populated (T4.3).
 * Growth tools (seo-audit, keyword-research, backlink-checker, performance) are now indexable.
 *
 * 2026-11-26 GSC remediation: /news and /learning-paths were removed from this set.
 * Both now render substantial content (LearningPaths renders 11 curated paths with FAQ
 * schema; News renders the LiveWire Convex-backed feed) and both are linked from the
 * header/footer nav, so they are no longer thin. Keeping them noindexed was the direct
 * cause of the GSC "Page with redirect" / "Crawled - currently not indexed" reports.
 *
 * 2026-11-26 GSC "Not found (404)" remediation: /learning/resources was also removed.
 * ResourceDownloads renders 6 static resources + Convex templates/digital assets + an
 * email opt-in — real unique content, now linked from the footer and in the sitemap.
 * /products/all stays noindexed (thin 3-product stub whose cards link to unprerendered
 * /product/<slug> 404s); /learning/workshops stays noindexed (stale Jan-2025 dates);
 * /community/* stay noindexed (empty Convex-backed directories). */
const THIN_NOINDEX = new Set([
  '/products/all',
  '/community/challenges',
  '/community/events',
  '/community/members',
  '/learning/workshops',
  '/resources/templates',
  '/learning/email-welcome-sequence',
]);

/** Auth / app shells — always prerender with noindex so nginx never serves homepage head (A5).
 * GSC historically reported 5xx on /dashboard/* and /creator-studio when the SPA crashed;
 * stable noindex HTML keeps crawlers on 200 without indexing private app chrome. */
const AUTH_NOINDEX = new Set([
  '/auth/login',
  '/auth/signup',
  '/auth/callback',
  '/dashboard',
  '/dashboard/courses',
  '/dashboard/playbook',
  '/dashboard/community',
  '/dashboard/profile',
  '/dashboard/content',
  '/dashboard/analytics',
  '/creator-studio',
  '/checkout',
]);

/** Build-time title/meta overrides for near-miss blog URLs (TR-2) when Convex seo fields lag. */
const ARTICLE_META_OVERRIDES = {
  'tiktok-growth-strategy-faceless': {
    title: 'Faceless TikTok Growth Strategy: Views Without Showing Your Face',
    description:
      'Learn a faceless TikTok growth system: hooks, posting cadence, AI-safe workflows, and monetization paths that do not require on-camera identity. Start free.',
  },
  'youtube-monetization-ai-faceless-policy-2026': {
    title: 'YouTube AI & Faceless Monetization Policy (2026 Guide)',
    description:
      'Stay policy-safe while monetizing faceless/AI YouTube channels. What “inauthentic content” means, disclosure tips, and a 2026 checklist creators can verify.',
  },
  'faceless-growth-challenge-30-days-2026': {
    title: '30-Day Faceless Growth Challenge (2026): Daily Plan',
    description:
      'A 30-day faceless creator challenge with daily publishing tasks, niche focus, and tracking checkpoints—built for anonymous YouTube, TikTok, and Instagram growth.',
  },
};

const TOOL_DEFS = [
  {
    path: '/tools/calculator',
    title: 'Profitability Calculator for Faceless Channels',
    description:
      'Estimate faceless channel revenue with CPM, upload cadence, and monetization mix assumptions you can audit. Free — no signup.',
    longCopy:
      'Model best/base/worst cases before you invest in production. Pair results with a niche from the database and a platform playbook so forecasts stay grounded.',
    faqs: [
      ['Is this CPM data guaranteed?', 'No — inputs are illustrative. Replace defaults with your niche research.'],
      ['Who should use it?', 'Creators choosing between niches or deciding whether ads + affiliates can cover costs.'],
    ],
  },
  {
    path: '/tools/niche-quiz',
    title: 'Niche Finder Quiz: Find Your Faceless Niche (Free)',
    description:
      'Answer 10 quick questions and get three faceless niche ideas matched to your interests, skills, and privacy preferences—plus a simple first-30-days plan.',
    longCopy:
      'Use the quiz as a filter, then open matching niche detail pages for formats, tools, and monetization notes. Re-run after you gain production experience.',
    faqs: [
      ['How accurate is the quiz?', 'It ranks fit signals — validate with the niche database and a small content test.'],
      ['Can I change answers later?', 'Yes. Treat it as a planning helper, not a permanent lock-in.'],
      ['Do I need an account?', 'No. Complete the quiz anonymously, then explore matching niche pages and tools.'],
    ],
  },
  {
    path: '/tools/seo-audit',
    title: 'Free On-Page SEO Audit for Creator Sites',
    description:
      'Free on-page SEO audit for titles, H1s, meta descriptions, alt text, and internal links on faceless creator pages. Fix issues before you publish.',
    longCopy:
      'Run an audit before publishing guides or niche landing pages. Fix missing titles, thin copy, and weak internal links first — then re-check Core Web Vitals with the performance monitor.',
    faqs: [
      ['Does this replace Ahrefs Site Audit?', 'No. It is a lightweight on-page checker for your own pages, not a full crawl suite.'],
      ['What should I fix first?', 'One H1, unique title/meta, crawlable internal links, and images with alt text.'],
    ],
  },
  {
    path: '/tools/keyword-research',
    title: 'Keyword Research for Faceless Content',
    description:
      'Generate keyword and question ideas for faceless YouTube, blogs, and short-form content without a paid suite. Start from a seed niche today.',
    longCopy:
      'Start from a seed topic (niche + platform), expand into questions and modifiers, then map winners to scripts and blog outlines. Cross-check intent with platform guides before filming.',
    faqs: [
      ['Are volumes exact?', 'Treat lists as ideation. Validate demand with Search Console and platform analytics.'],
      ['Best workflow?', 'Seed → cluster → outline → internal links from related guides.'],
    ],
  },
  {
    path: '/tools/backlink-checker',
    title: 'Backlink Checker for Creator Sites',
    description:
      'Inspect referring domains and link patterns so you can prioritize outreach and cleanup for creator sites. Free practical checker.',
    longCopy:
      'Use this when auditing a channel site or affiliate landing page. Focus on relevant referring domains, then earn links from niche roundups, tools directories, and original research posts.',
    faqs: [
      ['Is this a full backlink index?', 'No — it is a practical checker for planning, not a replacement for enterprise link databases.'],
      ['What links matter most?', 'Topically relevant pages with real traffic beat raw link counts.'],
    ],
  },
  {
    path: '/tools/performance',
    title: 'Core Web Vitals Performance Monitor',
    description:
      'Track Core Web Vitals and page-speed signals that affect rankings and ad viewability on creator sites. Catch LCP/CLS issues early.',
    longCopy:
      'After SEO fixes, measure LCP/CLS/INP style issues. Defer third-party scripts (ads load on-demand), compress hero media, and keep prerendered HTML lean for crawlers.',
    faqs: [
      ['Why performance for SEO?', 'Speed and stability improve UX signals and protect crawl efficiency.'],
      ['Quick wins?', 'Defer ads, compress images, avoid layout shifts, keep critical CSS small.'],
    ],
  },
  {
    path: '/tools/all',
    title: 'Free Faceless Creator Tools',
    description:
      'Free faceless creator tools: profitability calculator, niche quiz, SEO audit, keyword research, backlinks, and performance. Start with the quiz.',
    longCopy:
      'Start with niche + calculator, then SEO/keyword tools before publishing. Use performance checks before scaling traffic campaigns.',
    faqs: [
      ['Which tool first?', 'Niche quiz → calculator → keyword research → SEO audit.'],
      ['Are tools free?', 'Yes — built for anonymous creators planning faceless channels.'],
    ],
  },
  {
    path: '/tools/script-generator',
    title: 'Free AI Script Generator for Faceless Content',
    description:
      'Generate platform-optimized scripts for faceless YouTube, TikTok, and Instagram — hooks, structure, titles, and SEO tags. Free to try.',
    longCopy:
      'Use the script generator to draft a hook-first outline, then edit for your niche voice. Pair with Trend Scanner and platform guides before publishing.',
    faqs: [
      ['Is the script ready to post?', 'Treat it as a strong draft — add niche facts, disclosures, and your CTA.'],
      ['Which platforms?', 'YouTube long-form, Shorts, TikTok, and Instagram Reels styles are supported.'],
    ],
  },
  {
    path: '/tools/trend-scanner',
    title: 'Faceless Content Trend Scanner',
    description:
      'Find trending topics with strong viral potential for faceless YouTube and TikTok. Scan niches, compare competition, and shortlist ideas fast.',
    longCopy:
      'Scan a niche for rising topics, then validate with the niche database and script generator. Trends move quickly — re-check before you batch-produce.',
    faqs: [
      ['Are trends guaranteed?', 'No. Use them as ideation signals and validate with your analytics.'],
      ['Best next step?', 'Pick one trend → outline with Script Generator → publish on one platform first.'],
    ],
  },
];

function toolFaqJsonLd(tool) {
  if (!tool?.faqs?.length) return '';
  const data = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: tool.faqs.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
}

function toolAppJsonLd(tool) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: tool.title,
    url: `${SITE}${tool.path}`,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description: tool.description,
    provider: { '@type': 'Organization', name: 'ContentAnonymity', url: SITE },
  };
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
}

const STATIC_PAGE_META = {
  '/': {
    title: 'Faceless Content Guide: Grow Anonymously',
    description:
      'Start a privacy-first faceless channel. Free niche quiz, profit calculator, platform guides and policy-safe AI workflows for anonymous creators.',
    h1: 'Faceless Content Business Guide: Grow Anonymously',
  },
  '/blog': {
    title: 'Faceless Content Blog: Guides (2026)',
    description:
      'Browse expert guides on faceless YouTube, TikTok, monetization, and AI automation. Practical strategies for profitable anonymous channels. Start reading today.',
    h1: 'Faceless Content Blog & Guides',
  },
  '/platform-guides': {
    title: 'YouTube, TikTok & Instagram Faceless',
    description:
      'Master YouTube, TikTok & Instagram without revealing your identity. Platform-specific guides with proven strategies and AI tools. Dive in today.',
    h1: 'Platform Guides for Faceless Creators',
  },
  '/tools/all': {
    title: 'Free Faceless Creator Tools',
    description:
      'Free faceless creator tools: profitability calculator, niche quiz, SEO audit, keyword research, and performance checks. Start with the quiz.',
    h1: 'Free Creator Tools',
  },
  '/resources/niches': {
    title: '100+ Faceless Niches: Difficulty Guide',
    description:
      'Browse 130+ faceless niches by platform, effort and monetisation. Compare, shortlist and start with a plan that fits your skills.',
    h1: 'Faceless Niche Database',
  },
  '/learning/case-studies': {
    title: 'Faceless Case Studies & Timelines',
    description:
      '7 breakdowns across YouTube, TikTok, Instagram, Pinterest and LinkedIn: tactics, tools, timelines and income sources.',
    h1: 'Faceless Creator Case Studies',
  },
  '/learning/resources': {
    title: 'Free Templates & Checklists',
    description:
      'Download free resources for faceless creators: content calendars, niche lists, script templates, SEO checklists, and worksheets.',
    h1: 'Resource Downloads',
  },
  '/start-here': {
    title: 'Start Here: Faceless Content Journey',
    description:
      'Build a profitable faceless brand with a clear path: quiz, niche pick, platform setup, and monetization. Begin your first 90 days here.',
    h1: 'Your Faceless Content Journey Starts Here',
  },
  '/creator-roadmap': {
    title: 'AI Creator Roadmap for Anonymous Channels',
    description:
      'Get a step-by-step plan to build and monetize an anonymous content business — niche, skills, tools, and revenue milestones.',
    h1: 'AI Creator Roadmap',
  },
  '/opportunity-finder': {
    title: 'Content Opportunity Finder',
    description:
      'Discover high-impact content ideas, hooks, and platform templates for your faceless niche. Generate posts that can drive growth.',
    h1: 'Content Opportunity Finder',
  },
  '/monetization-matcher': {
    title: 'Monetization Matcher for Faceless Creators',
    description:
      'Match your niche and stage to revenue paths: affiliates, digital products, memberships, and ads — without relying on one platform.',
    h1: 'Monetization Matcher',
  },
  '/how-to-create-content-anonymously': {
    title: 'How to Create Content Anonymously',
    description:
      'Build a privacy-first faceless channel: anonymity levels, identity separation, tools, platform ID rules, payouts caution, risks, and a 30-day plan.',
    h1: 'How to Create Content Anonymously',
  },
  '/resources/100-faceless-content-niches': {
    title: '100+ Faceless Niches to Compare',
    description:
      'Browse faceless niches by platform, effort, monetisation potential, and policy risk. Compare options and build your first content plan.',
    h1: '100+ Faceless Content Niches',
  },
  '/guides/anonymous-youtube-channel-setup': {
    title: 'Anonymous YouTube Channel Setup',
    description:
      'Set up a faceless YouTube channel with privacy-first account hygiene, voice/visual stacks, AI disclosure cautions, and monetization realities.',
    h1: 'Anonymous YouTube Channel Setup',
  },
  '/guides/anonymous-payouts-for-creators': {
    title: 'Anonymous Payouts: Privacy vs KYC',
    description:
      'How faceless creators think about Stripe, PayPal, Wise, ads payouts, and tax reality—without fake-identity shortcuts.',
    h1: 'Anonymous Payouts for Creators',
  },
  '/guides/anonymous-tiktok-setup': {
    title: 'Anonymous TikTok Setup (2026)',
    description:
      'Start a privacy-first TikTok: faceless formats, account hygiene, AI labelling caution, and a simple posting system.',
    h1: 'Anonymous TikTok Setup',
  },
  '/guides/anonymous-instagram-setup': {
    title: 'Anonymous Instagram Setup (2026)',
    description:
      'Run a privacy-first Instagram: faceless Reels/carousels, account hygiene, Meta AI labelling caution, and a simple content system.',
    h1: 'Anonymous Instagram Setup',
  },
  '/guides/pen-name-legal-basics-for-creators': {
    title: 'Pen Name Basics for Faceless Creators',
    description:
      'How faceless creators use pen names: public brand vs legal identity, contracts, domains, and what a pen name does not protect.',
    h1: 'Pen Name Legal Basics for Creators',
  },
  '/guides/doxxing-prevention-for-creators': {
    title: 'Doxxing Prevention for Faceless Creators',
    description:
      'Reduce doxxing risk as a faceless creator: account hygiene, metadata, location leaks, cross-linking, and a calm incident response outline.',
    h1: 'Doxxing Prevention for Creators',
  },
  '/guides/voice-anonymization-for-creators': {
    title: 'Voice Anonymization for Faceless Creators',
    description:
      'Reduce voice-linkability as a faceless creator: TTS vs natural voice, consistency, disclosure caution, and a practical stack checklist.',
    h1: 'Voice Anonymization for Creators',
  },
  '/guides/ai-avatar-vs-voice-only': {
    title: 'AI Avatar vs Voice-Only Faceless Formats',
    description:
      'Compare AI avatar hosts vs voice-only faceless formats: privacy, policy labelling, production cost, and when each format fits.',
    h1: 'AI Avatar vs Voice-Only',
  },
  '/privacy/threat-models': {
    title: 'Privacy Threat Models for Creators',
    description:
      'Practical threat models per creator profile — main risks, recommended controls, and an explicit note that anonymity is not absolute.',
    h1: 'Privacy Threat Models for Anonymous Creators',
  },
  '/guides/faceless-ai-policy-watch': {
    title: 'Faceless & AI Policy Watch (2026)',
    description:
      'Living hub for faceless and AI-assisted creator policy risks on YouTube, TikTok, and Meta—with dated updates and primary-source links.',
    h1: 'Faceless & AI Policy Watch',
  },
  '/learning/email-welcome-sequence': {
    title: 'Welcome Email Sequence (ESP Pack)',
    description:
      'Copy-ready 5-email welcome sequence after the Niche Finder Quiz—plus a Day-14 re-engagement draft.',
    h1: 'Welcome email sequence',
  },
  '/faceless-content': {
    title: 'Faceless Content Hub',
    description:
      'Start here for faceless YouTube, monetization, AI workflows, and quality control for anonymous creators.',
    h1: 'Faceless Content Hub',
  },
  '/faceless-content/youtube': {
    title: 'Faceless YouTube Hub',
    description:
      'Hub for faceless YouTube setup, automation strategy, niches, and monetization without showing your face.',
    h1: 'Faceless YouTube',
  },
  '/faceless-content/monetization': {
    title: 'Faceless Monetization Hub',
    description:
      'Monetize faceless channels with ads alternatives, affiliates, digital products, and platform programs.',
    h1: 'Faceless Monetization',
  },
  '/getting-started': {
    title: 'How to Start a Faceless Content Business: Beginner Guide',
    description:
      'Follow this 4-week learning path to start your faceless content business. Research, produce, publish, and explore monetization — with realistic expectations. Start free today.',
    h1: 'Getting Started with Faceless Content',
  },
  '/about': {
    title: 'About ContentAnonymity — Editorial Team & Methodology',
    description:
      'Who runs ContentAnonymity, our research methodology, update and corrections policy, and how we help creators earn anonymously with policy-safe AI workflows.',
    h1: 'About ContentAnonymity',
  },
  '/trust-and-safety': {
    title: 'Trust & Safety — Editorial Standards & AI Policy',
    description:
      'Editorial independence, AI ethics, copyright compliance, affiliate transparency, income disclaimers, and creator privacy commitments at ContentAnonymity.',
    h1: 'Trust & Safety',
  },
  '/contact': {
    title: 'Contact ContentAnonymity',
    description: 'Contact ContentAnonymity for support, partnerships, and editorial questions.',
    h1: 'Contact',
  },
  '/privacy-policy': {
    title: 'Privacy Policy',
    description: 'How ContentAnonymity collects, uses, and protects personal data.',
    h1: 'Privacy Policy',
  },
  '/terms': {
    title: 'Terms of Service',
    description: 'Terms of service for using ContentAnonymity websites and tools.',
    h1: 'Terms of Service',
  },
  '/auth/login': {
    title: 'Login',
    description: 'Sign in to your ContentAnonymity account. This authentication page is private and not indexed.',
    h1: 'Sign In',
  },
  '/auth/signup': {
    title: 'Create Account',
    description: 'Create your ContentAnonymity account. This signup page is private and not indexed.',
    h1: 'Create Account',
  },
  '/auth/callback': {
    title: 'Completing Sign In',
    description: 'Completing secure OAuth sign-in. This intermediary page is not indexed.',
    h1: 'Completing Sign In',
  },
  '/dashboard': {
    title: 'Dashboard',
    description: 'Member dashboard for ContentAnonymity. Sign in required — this page is not indexed.',
    h1: 'Dashboard',
  },
  '/dashboard/courses': {
    title: 'Courses',
    description: 'Member courses for ContentAnonymity. Sign in required — this page is not indexed.',
    h1: 'Courses',
  },
  '/dashboard/playbook': {
    title: 'AI Playbook',
    description: 'Member AI playbook for ContentAnonymity. Sign in required — this page is not indexed.',
    h1: 'AI Playbook',
  },
  '/dashboard/community': {
    title: 'Community',
    description: 'Member community for ContentAnonymity. Sign in required — this page is not indexed.',
    h1: 'Community',
  },
  '/dashboard/profile': {
    title: 'Profile',
    description: 'Member profile for ContentAnonymity. Sign in required — this page is not indexed.',
    h1: 'Profile',
  },
  '/dashboard/content': {
    title: 'Content Studio',
    description: 'Member content tools for ContentAnonymity. Sign in required — this page is not indexed.',
    h1: 'Content Studio',
  },
  '/dashboard/analytics': {
    title: 'Analytics',
    description: 'Member analytics for ContentAnonymity. Sign in required — this page is not indexed.',
    h1: 'Analytics',
  },
  '/creator-studio': {
    title: 'Creator Studio',
    description: 'Creator Studio for ContentAnonymity members. Sign in required — this page is not indexed.',
    h1: 'Creator Studio',
  },
  '/checkout': {
    title: 'Checkout',
    description: 'Secure checkout for ContentAnonymity. This page is private and not indexed.',
    h1: 'Checkout',
  },
};

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function truncate(s, max) {
  const t = String(s ?? '').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const sp = cut.lastIndexOf(' ');
  const base = sp > Math.floor(max * 0.55) ? cut.slice(0, sp) : cut;
  return `${base.trimEnd()}…`;
}

/** Keep brand suffix intact while staying <= 60 chars (matches SEO.tsx). */
function brandTitle(headline) {
  const suffix = ' | ContentAnonymity';
  const max = 60;
  let h = String(headline ?? '').trim();
  h = h.replace(/\s*\|\s*ContentAnonymity\s*$/i, '').trim();
  if (!h) return 'ContentAnonymity';
  if ((h + suffix).length <= max) return h + suffix;
  return `${truncate(h, max - suffix.length)}${suffix}`;
}

/**
 * Load case-study records from the TS fallback config (authoritative public URLs).
 *
 * Parses src/config/caseStudies/caseStudiesFallback.ts for slug/title/excerpt/etc.
 * and resolves each `content: combine(NAME_A, NAME_B, ...)` against the four
 * sibling markdown files (each `export const NAME = \`...\`;` — verified to contain
 * no internal backticks or ${} interpolations, so a non-greedy regex is safe).
 */
function loadCaseStudyRecords() {
  const dir = path.join(root, 'src/config/caseStudies');
  const mainFile = path.join(dir, 'caseStudiesFallback.ts');
  if (!fs.existsSync(mainFile)) return [];
  const text = fs.readFileSync(mainFile, 'utf8');

  // Index every `export const NAME = \`...\`;` across the 4 markdown files.
  const mdFiles = [
    'caseStudiesMarkdown.ts',
    'caseStudiesMarkdownExpand.ts',
    'caseStudiesMarkdownExpand2.ts',
    'caseStudiesMarkdownExpand3.ts',
  ];
  const consts = new Map();
  for (const f of mdFiles) {
    const p = path.join(dir, f);
    if (!fs.existsSync(p)) continue;
    const src = fs.readFileSync(p, 'utf8');
    for (const m of src.matchAll(/export const (\w+) = `([\s\S]*?)`;/g)) {
      consts.set(m[1], m[2]);
    }
  }

  const bySlug = new Map();
  const blocks = text.split(/\{\s*slug:\s*"/).slice(1);
  for (const block of blocks) {
    const slug = block.match(/^([^"]+)"/)?.[1];
    if (!slug || !VALID_SLUG_RE.test(slug)) continue;
    const title = block.match(/title:\s*"([^"]+)"/)?.[1] || titleFromSlug(slug);
    const excerpt = block.match(/excerpt:\s*"([\s\S]*?)"\s*,?\s*\n\s*content:/)?.[1]
      || block.match(/excerpt:\s*"([^"]+)"/)?.[1]
      || '';
    const platform = block.match(/platform:\s*"([^"]+)"/)?.[1] || '';
    const niche = block.match(/niche:\s*"([^"]+)"/)?.[1] || '';
    const strategy = block.match(/strategy:\s*"([^"]+)"/)?.[1] || '';
    const timeline = block.match(/timeline:\s*"([^"]+)"/)?.[1] || '';
    const revenue = block.match(/revenue:\s*"([^"]+)"/)?.[1] || '';
    const keyPointsMatch = block.match(/keyPoints:\s*\[([\s\S]*?)\]/);
    const keyPoints = keyPointsMatch
      ? [...keyPointsMatch[1].matchAll(/"([^"]+)"/g)].map((m) => m[1])
      : [];
    // Resolve combine(NAME, NAME, ...) argument names against the markdown consts.
    const combineMatch = block.match(/content:\s*combine\(([\s\S]*?)\)/);
    let content = '';
    if (combineMatch) {
      const names = [...combineMatch[1].matchAll(/(\w+)/g)].map((m) => m[1]);
      content = names
        .map((n) => (consts.get(n) || '').trim())
        .filter(Boolean)
        .join('\n\n');
    }
    bySlug.set(slug, { slug, title, excerpt, platform, niche, strategy, timeline, revenue, keyPoints, content });
  }
  return [...bySlug.values()];
}

function extractQuotedArray(block, key) {
  const m = block.match(new RegExp(`${key}:\\s*\\[([\\s\\S]*?)\\]`));
  if (!m) return [];
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
}

/** Load slug list from fallback niche TS sources (authoritative public URLs). */
function loadFallbackNicheRecords() {
  const files = [
    path.join(root, 'src/config/niches/fallbackCore.ts'),
    path.join(root, 'src/config/niches/fallbackBulk.ts'),
  ];
  const bySlug = new Map();
  for (const file of files) {
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    const blocks = text.split(/\{\s*slug:\s*"/).slice(1);
    for (const block of blocks) {
      const slug = block.match(/^([^"]+)"/)?.[1];
      if (!slug || !VALID_NICHE_SLUG_RE.test(slug)) continue;
      const nicheName = block.match(/nicheName:\s*"([^"]+)"/)?.[1] || titleFromSlug(slug);
      const description = block.match(/description:\s*"([^"]+)"/)?.[1] || '';
      const categoryName = block.match(/categoryName:\s*"([^"]+)"/)?.[1] || '';
      const difficultyLevel = block.match(/difficultyLevel:\s*"([^"]+)"/)?.[1] || '';
      const competitionLevel = block.match(/competitionLevel:\s*"([^"]+)"/)?.[1] || '';
      const primaryContentFocus = block.match(/primaryContentFocus:\s*"([^"]+)"/)?.[1] || '';
      const targetAudience = block.match(/targetAudience:\s*"([^"]+)"/)?.[1] || '';
      const timeToMonetization = block.match(/timeToMonetization:\s*"([^"]+)"/)?.[1] || '';
      const longFormMatch = block.match(/longFormContent:\s*`([\s\S]*?)`/);
      const longFormContent = longFormMatch?.[1]?.trim() || '';
      const contentIdeas = [...block.matchAll(/contentTitle:\s*"([^"]+)"/g)].map((m) => ({
        contentTitle: m[1],
      }));
      bySlug.set(slug, {
        slug,
        nicheName,
        description,
        categoryName,
        difficultyLevel,
        competitionLevel,
        primaryContentFocus,
        targetAudience,
        timeToMonetization,
        longFormContent,
        contentIdeas,
        monetizationStrategies: extractQuotedArray(block, 'monetizationStrategies'),
        risks: extractQuotedArray(block, 'risks'),
        requiredTools: extractQuotedArray(block, 'requiredTools'),
        bestAiTools: extractQuotedArray(block, 'bestAiTools'),
      });
    }
  }
  return [...bySlug.values()];
}

function normalizeNichesForSeo(convexNiches, fallbackNiches) {
  const bySlug = new Map();
  for (const f of fallbackNiches) {
    bySlug.set(f.slug, {
      ...f,
      source: 'fallback',
    });
  }
  for (const n of convexNiches || []) {
    const slug = nichePublicSlug(n);
    if (!slug || isOpaqueNicheParam(slug)) continue;
    const prev = bySlug.get(slug);
    bySlug.set(slug, {
      ...prev,
      slug,
      nicheName: n.nicheName || prev?.nicheName || titleFromSlug(slug),
      description: n.description || prev?.description || '',
      difficultyLevel: n.difficultyLevel || prev?.difficultyLevel,
      competitionLevel: n.competitionLevel || prev?.competitionLevel,
      profitabilityScore: n.profitabilityScore ?? prev?.profitabilityScore,
      categoryName: n.category?.name || prev?.categoryName,
      primaryContentFocus: n.primaryContentFocus || prev?.primaryContentFocus,
      targetAudience: n.targetAudience || prev?.targetAudience,
      timeToMonetization: n.timeToMonetization || prev?.timeToMonetization,
      monetizationStrategies: n.monetizationStrategies || prev?.monetizationStrategies,
      risks: n.risks || prev?.risks,
      requiredTools: n.requiredTools || prev?.requiredTools,
      bestAiTools: n.bestAiTools || prev?.bestAiTools,
      contentIdeas: n.contentIdeas || prev?.contentIdeas,
      longFormContent: n.longFormContent || prev?.longFormContent,
      source: prev ? 'merged' : 'convex',
    });
  }
  return [...bySlug.values()].sort((a, b) => a.nicheName.localeCompare(b.nicheName));
}

function titleFromSlug(slug) {
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function isCanonicalGuide(g) {
  const slug = (g.slug ?? '').trim();
  if (!VALID_SLUG_RE.test(slug) || AUTO_GUIDE_SLUG_RE.test(slug)) return false;
  const title = (g.title ?? '').trim();
  if (!title || /^untitled(\s+guide)?$/i.test(title)) return false;
  const content = (g.content ?? '').trim();
  const excerpt = (g.excerpt ?? '').trim();
  if (!content && !excerpt) return false;
  if (g.redirectToSlug) return false;
  return true;
}

function isCanonicalArticle(a) {
  const slug = (a.slug ?? '').trim();
  if (!VALID_SLUG_RE.test(slug) || EXCLUDED_ARTICLE_SLUGS.has(slug)) return false;
  if (a.redirectToSlug) return false;
  return true;
}

function isSubstantialArticle(a) {
  return isCanonicalArticle(a) && countArticleWords(a.content) >= MIN_ARTICLE_WORDS;
}

function looksLikeHtml(s) {
  return /<(h[1-6]|p|div|section|article|ul|ol|li|table|blockquote|pre|figure|img|a)\b/i.test(s);
}

/**
 * Convex articles often store structured JSON: { intro, sections:[{heading,content}], conclusion }.
 * SiteOne crawl showed these dumped as one escaped <p> — render real H2s for crawlers.
 */
function articleContentToHtml(raw) {
  if (raw == null) return '';
  if (typeof raw === 'object') {
    return structuredArticleToHtml(raw) || '';
  }
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      const structured = structuredArticleToHtml(parsed);
      if (structured) return structured;
    } catch {
      /* fall through to markdown */
    }
  }
  return markdownToHtml(trimmed);
}

function structuredArticleToHtml(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return '';
  const intro = typeof obj.intro === 'string' ? obj.intro.trim() : '';
  const body = typeof (obj.body ?? obj.content) === 'string' ? String(obj.body ?? obj.content).trim() : '';
  const conclusion = typeof obj.conclusion === 'string' ? obj.conclusion.trim() : '';
  const sections = Array.isArray(obj.sections) ? obj.sections : [];
  const tools = Array.isArray(obj.tools) ? obj.tools : [];
  if (!intro && !body && !conclusion && sections.length === 0 && tools.length === 0) return '';

  const parts = [];
  if (intro) parts.push(`<p>${inlineMd(intro)}</p>`);
  if (body) parts.push(markdownToHtml(body));
  for (const section of sections) {
    if (!section || typeof section !== 'object') continue;
    const heading =
      (typeof section.heading === 'string' && section.heading) ||
      (typeof section.title === 'string' && section.title) ||
      '';
    const content =
      (typeof section.content === 'string' && section.content) ||
      (typeof section.body === 'string' && section.body) ||
      '';
    if (heading) parts.push(`<h2>${escapeHtml(heading)}</h2>`);
    if (content) parts.push(markdownToHtml(content));
  }
  if (tools.length) {
    const toolsHeading =
      typeof obj.tools_heading === 'string' && obj.tools_heading.trim()
        ? obj.tools_heading.trim()
        : 'Tools';
    parts.push(`<h2>${escapeHtml(toolsHeading)}</h2><ul>`);
    for (const tool of tools) {
      if (typeof tool === 'string') {
        parts.push(`<li>${escapeHtml(tool)}</li>`);
      } else if (tool && typeof tool === 'object') {
        const name = tool.name || tool.title || '';
        const desc = tool.description || tool.desc || '';
        if (name) {
          parts.push(
            `<li><strong>${escapeHtml(String(name))}</strong>${
              desc ? ` — ${escapeHtml(String(desc))}` : ''
            }</li>`,
          );
        }
      }
    }
    parts.push('</ul>');
  }
  if (conclusion) {
    parts.push('<h2>Conclusion</h2>');
    parts.push(markdownToHtml(conclusion));
  }
  return parts.filter(Boolean).join('\n');
}

function markdownToHtml(md) {
  if (!md || typeof md !== 'string') return '';
  let trimmed = md.trim();
  // Some CSV imports store HTML as entities
  if (!looksLikeHtml(trimmed) && /&lt;[a-z]/i.test(trimmed)) {
    trimmed = trimmed
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, '&');
  }
  if (looksLikeHtml(trimmed)) {
    // Already HTML — strip scripts only; do not escape
    return trimmed.replace(/<script[\s\S]*?<\/script>/gi, '');
  }
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let para = [];
  const flushPara = () => {
    if (!para.length) return;
    const text = para.join(' ').trim();
    if (text) out.push(`<p>${inlineMd(text)}</p>`);
    para = [];
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flushPara();
      continue;
    }
    if (/^###\s+/.test(line)) {
      flushPara();
      out.push(`<h3>${inlineMd(line.replace(/^###\s+/, ''))}</h3>`);
      continue;
    }
    if (/^##\s+/.test(line)) {
      flushPara();
      out.push(`<h2>${inlineMd(line.replace(/^##\s+/, ''))}</h2>`);
      continue;
    }
    if (/^#\s+/.test(line)) {
      flushPara();
      // Skip duplicate H1 — page already has one
      out.push(`<h2>${inlineMd(line.replace(/^#\s+/, ''))}</h2>`);
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      flushPara();
      out.push(`<li>${inlineMd(line.replace(/^[-*]\s+/, ''))}</li>`);
      continue;
    }
    para.push(line.trim());
  }
  flushPara();
  // Wrap consecutive li
  let html = out.join('\n');
  html = html.replace(/(?:<li>[\s\S]*?<\/li>\n?)+/g, (block) => `<ul>${block}</ul>`);
  return html;
}

function inlineMd(text) {
  let s = escapeHtml(text);
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+|\/[^)]+)\)/g, '<a href="$2">$1</a>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  return s;
}

function routesFromSitemap() {
  if (!fs.existsSync(sitemapPath)) return ['/'];
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const routes = [];
  const seen = new Set();
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    let pathname = new URL(m[1].trim()).pathname || '/';
    if (pathname !== '/' && pathname.endsWith('/')) pathname = pathname.slice(0, -1);
    if (seen.has(pathname)) continue;
    seen.add(pathname);
    routes.push(pathname);
  }
  return routes;
}

function loadShell() {
  const shellPath = path.join(dist, 'index.html');
  if (!fs.existsSync(shellPath)) {
    throw new Error('dist/index.html missing — run vite build first');
  }
  // Strip any residual AdSense loader from the Vite shell (T6.1 — load on-demand in SPA only)
  return fs
    .readFileSync(shellPath, 'utf8')
    .replace(
      /<script[^>]+pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js[^>]*>\s*<\/script>/gi,
      '',
    );
}

function replaceNamedMeta(html, name, content) {
  const re = new RegExp(`<meta\\s+name=["']${name}["']\\s+content=["'][^"']*["']\\s*/?>`, 'i');
  if (re.test(html)) {
    return html.replace(re, `<meta name="${name}" content="${escapeHtml(content)}" />`);
  }
  return `${html.replace(/<\/head>/i, `  <meta name="${name}" content="${escapeHtml(content)}" />\n</head>`)}`;
}

function replacePropertyMeta(html, property, content) {
  const re = new RegExp(
    `<meta\\s+property=["']${property}["']\\s+content=["'][^"']*["']\\s*/?>`,
    'i',
  );
  if (re.test(html)) {
    return html.replace(re, `<meta property="${property}" content="${escapeHtml(content)}" />`);
  }
  return html.replace(
    /<\/head>/i,
    `  <meta property="${property}" content="${escapeHtml(content)}" />\n</head>`,
  );
}

function applyHead(html, { title, description, canonical, type = 'website' }) {
  let out = html;
  out = out.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  // Drop obsolete meta-title (duplicate of <title>)
  out = out.replace(/<meta\s+name=["']title["']\s+content=["'][^"']*["']\s*\/?>/gi, '');
  out = out.replace(/<meta\s+name=["']keywords["']\s+content=["'][^"']*["']\s*\/?>/gi, '');
  out = out.replace(/<meta\s+name=["']revisit-after["']\s+content=["'][^"']*["']\s*\/?>/gi, '');
  out = replaceNamedMeta(out, 'description', description);
  out = replaceNamedMeta(
    out,
    'robots',
    'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1',
  );
  if (/<link[^>]+rel=["']canonical["']/i.test(out)) {
    out = out.replace(/<link[^>]+rel=["']canonical["'][^>]*>/i, `<link rel="canonical" href="${canonical}" />`);
  } else {
    out = out.replace(/<\/head>/i, `  <link rel="canonical" href="${canonical}" />\n</head>`);
  }
  out = replacePropertyMeta(out, 'og:type', type);
  out = replacePropertyMeta(out, 'og:url', canonical);
  out = replacePropertyMeta(out, 'og:title', title);
  out = replacePropertyMeta(out, 'og:description', description);
  out = replaceNamedMeta(out, 'twitter:url', canonical);
  out = replaceNamedMeta(out, 'twitter:title', title);
  out = replaceNamedMeta(out, 'twitter:description', description);
  return out;
}

function siteNavHtml() {
  return `<nav aria-label="Primary">
  <a href="/">Home</a> ·
  <a href="/getting-started">Getting Started</a> ·
  <a href="/blog">Blog</a> ·
  <a href="/learning-paths">Learning Paths</a> ·
  <a href="/platform-guides">Platform Guides</a> ·
  <a href="/faceless-content">Faceless Content</a> ·
  <a href="/faceless-content/youtube">YouTube</a> ·
  <a href="/faceless-content/monetization">Monetization</a> ·
  <a href="/tools/all">Tools</a> ·
  <a href="/learning/case-studies">Case Studies</a> ·
  <a href="/learning/resources">Resources</a> ·
  <a href="/news">News</a> ·
  <a href="/resources/niches">Niches</a>
</nav>`;
}

function siteFooterHtml() {
  return `<footer>
  <p><a href="/">ContentAnonymity</a> — privacy-first faceless content.</p>
  <p>
    <a href="/about">About</a> ·
    <a href="/contact">Contact</a> ·
    <a href="/privacy-policy">Privacy Policy</a> ·
    <a href="/terms">Terms</a> ·
    <a href="/getting-started">Getting Started</a> ·
    <a href="/blog">Blog</a> ·
    <a href="/learning-paths">Learning Paths</a> ·
    <a href="/platform-guides">Platform Guides</a> ·
    <a href="/faceless-content">Faceless Content</a> ·
    <a href="/tools/all">Tools</a> ·
    <a href="/learning/resources">Resources</a> ·
    <a href="/tools/seo-audit">SEO Audit</a> ·
    <a href="/tools/keyword-research">Keyword Research</a> ·
    <a href="/tools/backlink-checker">Backlink Checker</a> ·
    <a href="/tools/performance">Performance</a> ·
    <a href="/news">News</a> ·
    <a href="/resources/niches">Niches</a> ·
    <a href="/starter-kit">Starter Kit</a>
  </p>
</footer>`;
}

function linkList(items) {
  if (!items.length) return '<p>No items published yet.</p>';
  return `<ul>${items
    .map(
      (it) =>
        `<li><a href="${escapeHtml(it.href)}">${escapeHtml(it.label)}</a>${
          it.excerpt ? ` — ${escapeHtml(truncate(it.excerpt, 140))}` : ''
        }</li>`,
    )
    .join('\n')}</ul>`;
}

function breadcrumbJsonLd(crumbs) {
  if (!crumbs?.length) return '';
  const items = crumbs.map((c, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: c.name,
    item: c.href.startsWith('http') ? c.href : `${SITE}${c.href === '/' ? '/' : c.href}`,
  }));
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items,
  };
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
}

function articleJsonLd({ headline, description, path, datePublished, dateModified }) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline,
    description,
    datePublished: datePublished || undefined,
    dateModified: dateModified || datePublished || undefined,
    author: {
      '@type': 'Organization',
      name: 'ContentAnonymity',
      url: SITE,
    },
    publisher: {
      '@type': 'Organization',
      name: 'ContentAnonymity',
      logo: {
        '@type': 'ImageObject',
        url: `${SITE}/logo-icon.svg`,
      },
    },
    mainEntityOfPage: `${SITE}${path}`,
    image: `${SITE}/og-image.png`,
  };
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
}

function wrapRoot({ h1, lead, mainHtml, crumbs, jsonLd = '' }) {
  const crumbHtml = crumbs?.length
    ? `<nav aria-label="Breadcrumb"><ol>${crumbs
        .map((c, i) =>
          i === crumbs.length - 1
            ? `<li aria-current="page">${escapeHtml(c.name)}</li>`
            : `<li><a href="${escapeHtml(c.href)}">${escapeHtml(c.name)}</a></li>`,
        )
        .join(' › ')}</ol></nav>`
    : '';
  return `<div data-prerender-static="true">
${breadcrumbJsonLd(crumbs)}
${jsonLd}
${siteNavHtml()}
${crumbHtml}
<main id="main-content">
  <h1>${escapeHtml(h1)}</h1>
  ${lead ? `<p>${escapeHtml(lead)}</p>` : ''}
  ${mainHtml}
</main>
${siteFooterHtml()}
</div>`;
}

function metaForRoute(route, articlesBySlug, guidesBySlug, nichesBySlug, caseStudiesBySlug) {
  if (STATIC_PAGE_META[route]) {
    const m = STATIC_PAGE_META[route];
    const h1 = m.h1.length > 70 ? truncate(m.h1, 68) : m.h1;
    return {
      title: brandTitle(m.title.replace(/\s*\|\s*ContentAnonymity\s*$/i, '')),
      description: truncate(m.description, 155),
      canonical: route === '/' ? `${SITE}/` : `${SITE}${route}`,
      type: 'website',
      h1,
    };
  }

  const blog = route.match(/^\/blog\/([^/]+)$/);
  if (blog) {
    const a = articlesBySlug.get(blog[1]);
    const override = ARTICLE_META_OVERRIDES[blog[1]];
    const headline = override?.title || a?.seoTitle || a?.title || titleFromSlug(blog[1]);
    const description =
      override?.description ||
      a?.metaDescription ||
      a?.excerpt ||
      `Read ${headline} — practical guidance for faceless creators on ContentAnonymity.`;
    const h1raw = a?.title || headline;
    return {
      title: brandTitle(headline),
      description: truncate(description, 155),
      canonical: `${SITE}${route}`,
      type: 'article',
      h1: h1raw.length > 70 ? truncate(h1raw, 68) : h1raw,
    };
  }

  const guide = route.match(/^\/platform-guides\/([^/]+)$/);
  if (guide) {
    const g = guidesBySlug.get(guide[1]);
    const headline = g?.title || titleFromSlug(guide[1]);
    const description =
      g?.excerpt ||
      `${headline} — platform guide for faceless creators on ContentAnonymity.`;
    return {
      title: brandTitle(headline),
      description: truncate(description, 155),
      canonical: `${SITE}${route}`,
      type: 'article',
      h1: headline.length > 70 ? truncate(headline, 68) : headline,
    };
  }

  const caseStudy = route.match(/^\/learning\/case-studies\/([^/]+)$/);
  if (caseStudy) {
    const cs = caseStudiesBySlug?.get(caseStudy[1]);
    const headline = cs?.title || titleFromSlug(caseStudy[1]);
    const description =
      cs?.excerpt ||
      `${headline} — faceless creator case study on ContentAnonymity.`;
    return {
      title: brandTitle(headline),
      description: truncate(description, 155),
      canonical: `${SITE}${route}`,
      type: 'article',
      h1: headline.length > 70 ? truncate(headline, 68) : headline,
    };
  }

  const niche = route.match(/^\/niches\/([^/]+)$/);
  if (niche) {
    const n = nichesBySlug?.get(niche[1]);
    const headline = n?.nicheName || titleFromSlug(niche[1]);
    const description =
      n?.description ||
      `${headline} niche analysis for faceless creators — formats, monetization, and tools on ContentAnonymity.`;
    return {
      title: brandTitle(`${headline} Niche`),
      description: truncate(description, 155),
      canonical: `${SITE}${route}`,
      type: 'article',
      h1: headline.length > 70 ? truncate(headline, 68) : headline,
    };
  }

  const tool = TOOL_DEFS.find((t) => t.path === route);
  if (tool) {
    return {
      title: brandTitle(tool.title),
      description: truncate(tool.description, 155),
      canonical: `${SITE}${route}`,
      type: 'website',
      h1: tool.title,
    };
  }

  const headline = titleFromSlug(route.split('/').filter(Boolean).pop() || 'Page');
  return {
    title: brandTitle(headline),
    description: truncate(
      `${headline} on ContentAnonymity — privacy-first faceless content guides and tools.`,
      155,
    ),
    canonical: `${SITE}${route}`,
    type: 'website',
    h1: headline,
  };
}

function bodyForRoute(route, meta, ctx) {
  const { articles, guides, niches, articlesBySlug, guidesBySlug, caseStudies, caseStudiesBySlug } = ctx;

  if (route === '/blog') {
    const topNiches = niches.slice(0, 12).map((n) => ({
      href: `/niches/${n.slug}`,
      label: n.nicheName,
    }));
    return wrapRoot({
      h1: meta.h1,
      lead: 'All published guides and articles for faceless creators.',
      crumbs: [
        { name: 'Home', href: '/' },
        { name: 'Blog', href: '/blog' },
      ],
      mainHtml: `<h2>Latest guides</h2>
      ${linkList(
        articles.map((a) => ({
          href: `/blog/${a.slug}`,
          label: a.title,
          excerpt: a.excerpt,
        })),
      )}
      <h2>Pair articles with a niche</h2>
      ${linkList(topNiches)}
      <p><a href="/resources/niches">Full niche database</a> · <a href="/platform-guides">Platform guides</a> · <a href="/faceless-content">Faceless Content Hub</a></p>`,
    });
  }

  if (route === '/learning/case-studies') {
    return wrapRoot({
      h1: meta.h1,
      lead: 'Real breakdowns of faceless content strategies across YouTube, TikTok, Instagram, and more.',
      crumbs: [
        { name: 'Home', href: '/' },
        { name: 'Case Studies', href: '/learning/case-studies' },
      ],
      mainHtml: `<h2>All case studies</h2>
      ${linkList(
        (caseStudies || []).map((cs) => ({
          href: `/learning/case-studies/${cs.slug}`,
          label: cs.title,
          excerpt: cs.excerpt,
        })),
      )}
      <p>Related: <a href="/blog">Blog guides</a> · <a href="/platform-guides">Platform guides</a> · <a href="/learning-paths">Learning paths</a> · <a href="/tools/all">Creator tools</a></p>`,
    });
  }

  const caseStudy = route.match(/^\/learning\/case-studies\/([^/]+)$/);
  if (caseStudy) {
    const cs = caseStudiesBySlug?.get(caseStudy[1]);
    const contentHtml = cs?.content ? markdownToHtml(cs.content) : '';
    const siblings = (caseStudies || [])
      .filter((x) => x.slug !== caseStudy[1])
      .slice(0, 6)
      .map((x) => ({ href: `/learning/case-studies/${x.slug}`, label: x.title }));
    const facts = cs
      ? `<ul>
          ${cs.platform ? `<li><strong>Platform:</strong> ${escapeHtml(cs.platform)}</li>` : ''}
          ${cs.niche ? `<li><strong>Niche:</strong> ${escapeHtml(cs.niche)}</li>` : ''}
          ${cs.timeline ? `<li><strong>Timeline:</strong> ${escapeHtml(cs.timeline)}</li>` : ''}
          ${cs.strategy ? `<li><strong>Strategy:</strong> ${escapeHtml(cs.strategy)}</li>` : ''}
        </ul>`
      : '';
    const keyPointsHtml = cs?.keyPoints?.length
      ? `<h2>Key takeaways</h2><ul>${cs.keyPoints.map((k) => `<li>${escapeHtml(k)}</li>`).join('')}</ul>`
      : '';
    return wrapRoot({
      h1: meta.h1,
      lead: cs?.excerpt || meta.description,
      crumbs: [
        { name: 'Home', href: '/' },
        { name: 'Case Studies', href: '/learning/case-studies' },
        { name: truncate(meta.h1, 48), href: route },
      ],
      jsonLd: articleJsonLd({
        headline: meta.h1,
        description: meta.description,
        path: route,
      }),
      mainHtml: `<article>
        ${facts}
        ${keyPointsHtml}
        ${contentHtml || `<p>${escapeHtml(cs?.excerpt || 'Case study content loading…')}</p>`}
      </article>
      <h2>More case studies</h2>
      ${linkList(siblings)}
      <p><a href="/learning/case-studies">All case studies</a> · <a href="/blog">Blog</a> · <a href="/platform-guides">Platform guides</a> · <a href="/tools/all">Creator tools</a></p>`,
    });
  }

  if (route === '/learning/resources') {
    const resources = [
      { label: 'Content Calendar Template', excerpt: 'Monthly content planning calendar with posting schedule (Excel).' },
      { label: 'Profitable Niches List', excerpt: '100+ profitable niches with competition analysis (PDF).' },
      { label: 'Video Script Template', excerpt: 'Ready-to-use script template for faceless videos (Word).' },
      { label: 'SEO Checklist', excerpt: 'Complete SEO checklist for YouTube optimization (PDF).' },
      { label: 'Niche Research Worksheet', excerpt: 'Interactive worksheet for niche validation (Excel).' },
      { label: 'Community Engagement Guide', excerpt: 'Strategies for building engaged communities (PDF).' },
    ];
    return wrapRoot({
      h1: meta.h1,
      lead: 'Checklists, PDFs, spreadsheets, and templates to accelerate your faceless content success.',
      crumbs: [
        { name: 'Home', href: '/' },
        { name: 'Resources', href: '/learning/resources' },
      ],
      mainHtml: `<h2>Free downloads</h2>
      <ul>${resources
        .map(
          (r) =>
            `<li><strong>${escapeHtml(r.label)}</strong> — ${escapeHtml(r.excerpt)}</li>`,
        )
        .join('\n')}</ul>
      <h2>Get new resources by email</h2>
      <p>Join the list for templates, prompts, and checklists. Unsubscribe anytime.</p>
      <p>Related: <a href="/resources/templates">Template library</a> · <a href="/starter-kit">Starter kit</a> · <a href="/tools/all">Creator tools</a> · <a href="/blog">Blog guides</a></p>`,
    });
  }

  if (route === '/platform-guides') {
    return wrapRoot({
      h1: meta.h1,
      lead: 'Platform-specific playbooks for anonymous creators.',
      crumbs: [
        { name: 'Home', href: '/' },
        { name: 'Platform Guides', href: '/platform-guides' },
      ],
      mainHtml: linkList(
        guides.map((g) => ({
          href: `/platform-guides/${g.slug}`,
          label: g.title,
          excerpt: g.excerpt,
        })),
      ),
    });
  }

  if (route === '/tools/all') {
    return wrapRoot({
      h1: meta.h1,
      lead: 'Free tools to plan niches, revenue, and SEO for faceless channels.',
      crumbs: [
        { name: 'Home', href: '/' },
        { name: 'Tools', href: '/tools/all' },
      ],
      mainHtml: linkList(
        TOOL_DEFS.filter((t) => t.path !== '/tools/all').map((t) => ({
          href: t.path,
          label: t.title,
          excerpt: t.description,
        })),
      ),
    });
  }

  if (route === '/resources/niches') {
    const items = niches.slice(0, 200).map((n) => ({
      href: `/niches/${n.slug}`,
      label: n.nicheName || 'Niche',
      excerpt: n.description,
    }));
    return wrapRoot({
      h1: meta.h1,
      lead:
        'Browse faceless-friendly niches with difficulty, monetization notes, and startup considerations. Every niche below uses a stable slug URL for crawlers.',
      crumbs: [
        { name: 'Home', href: '/' },
        { name: 'Niches', href: '/resources/niches' },
      ],
      mainHtml: `<h2>How to use this niche database</h2>
      <p>Pick a niche that matches your skills and risk tolerance, then open the detail page for formats, tools, and monetization ideas. Cross-check with the <a href="/tools/niche-quiz">Niche Finder Quiz</a> and <a href="/tools/calculator">Profitability Calculator</a>.</p>
      <h2>All niches</h2>
      ${linkList(items)}
      <p>Related: <a href="/blog">Blog guides</a> · <a href="/faceless-content">Faceless Content Hub</a> · <a href="/getting-started">Getting Started</a></p>`,
    });
  }

  const nicheRoute = route.match(/^\/niches\/([^/]+)$/);
  if (nicheRoute) {
    const slug = nicheRoute[1];
    const idx = niches.findIndex((x) => x.slug === slug);
    const n = idx >= 0 ? niches[idx] : null;
    const nicheName = n?.nicheName || meta.h1;
    // Prefer same-category peers (topical cluster) before circular fallback — reduces
    // "Google chose different canonical" from near-identical neighbor rings.
    const related = [];
    const sameCat = niches.filter(
      (x) => x.slug !== slug && x.categoryName && x.categoryName === n?.categoryName,
    );
    for (const other of sameCat) {
      if (related.length >= 8) break;
      related.push({ href: `/niches/${other.slug}`, label: other.nicheName });
    }
    if (related.length < 6 && niches.length > 1 && idx >= 0) {
      for (let step = 1; step <= 12 && related.length < 8; step++) {
        const other = niches[(idx + step) % niches.length];
        if (other.slug !== slug && !related.some((r) => r.href === `/niches/${other.slug}`)) {
          related.push({ href: `/niches/${other.slug}`, label: other.nicheName });
        }
      }
    }
    const enrichment = buildNicheEnrichment({
      slug,
      nicheName,
      categoryName: n?.categoryName,
      difficultyLevel: n?.difficultyLevel,
      competitionLevel: n?.competitionLevel,
      primaryContentFocus: n?.primaryContentFocus,
      targetAudience: n?.targetAudience,
      monetizationStrategies: n?.monetizationStrategies,
      risks: n?.risks,
      requiredTools: n?.requiredTools,
      bestAiTools: n?.bestAiTools,
      contentIdeas: n?.contentIdeas,
      timeToMonetization: n?.timeToMonetization,
    });
    const checklistHtml = enrichment.starterChecklist
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join('');
    const weekHtml = enrichment.weekOnePlan.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
    const faqHtml = enrichment.faq
      .map(
        (item) =>
          `<dt>${escapeHtml(item.question)}</dt><dd>${escapeHtml(item.answer)}</dd>`,
      )
      .join('');
    const guideLinks = enrichment.relatedLinks
      .map((link) => `<li><a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a></li>`)
      .join('');
    const ideaTitles = (n?.contentIdeas ?? [])
      .map((i) => (typeof i === 'string' ? i : i?.contentTitle))
      .filter(Boolean)
      .slice(0, 5);
    const ideasHtml = ideaTitles.length
      ? `<h2>Content angles for ${escapeHtml(nicheName)}</h2><ul>${ideaTitles
          .map((t) => `<li>${escapeHtml(t)}</li>`)
          .join('')}</ul>`
      : '';
    const monetization = (n?.monetizationStrategies ?? []).filter(Boolean).slice(0, 5);
    const monetizationHtml = monetization.length
      ? `<h2>Monetization paths for ${escapeHtml(nicheName)}</h2><ul>${monetization
          .map((m) => `<li>${escapeHtml(m)}</li>`)
          .join('')}</ul>`
      : '';
    const risks = (n?.risks ?? []).filter(Boolean).slice(0, 4);
    const risksHtml = risks.length
      ? `<h2>Risks specific to ${escapeHtml(nicheName)}</h2><ul>${risks
          .map((r) => `<li>${escapeHtml(r)}</li>`)
          .join('')}</ul>`
      : '';
    const tools = [...(n?.requiredTools ?? []), ...(n?.bestAiTools ?? [])]
      .filter(Boolean)
      .slice(0, 6);
    const toolsHtml = tools.length
      ? `<h2>Tools that fit ${escapeHtml(nicheName)}</h2><ul>${tools
          .map((t) => `<li>${escapeHtml(t)}</li>`)
          .join('')}</ul>`
      : '';
    const audienceHtml = n?.targetAudience
      ? `<h2>Who ${escapeHtml(nicheName)} is for</h2><p>${escapeHtml(n.targetAudience)}</p>`
      : '';
    const focusHtml = n?.primaryContentFocus
      ? `<h2>Primary content focus</h2><p>${escapeHtml(n.primaryContentFocus)}</p>`
      : '';
    const longFormHtml = n?.longFormContent
      ? `<h2>Deep dive: ${escapeHtml(nicheName)}</h2>${markdownToHtml(n.longFormContent)}`
      : '';
    const metaBits = [
      n?.categoryName ? `Category: ${escapeHtml(n.categoryName)}` : null,
      n?.difficultyLevel ? `Difficulty: ${escapeHtml(n.difficultyLevel)}` : null,
      n?.competitionLevel ? `Competition: ${escapeHtml(n.competitionLevel)}` : null,
      n?.timeToMonetization
        ? `Time to monetization: ${escapeHtml(n.timeToMonetization)}`
        : null,
      `Last reviewed ${escapeHtml(enrichment.lastReviewed)}`,
    ]
      .filter(Boolean)
      .join(' · ');
    const webPageLd = {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      '@id': `${SITE}${route}#webpage`,
      url: `${SITE}${route}`,
      name: meta.h1,
      description: n?.description || meta.description,
      isPartOf: { '@type': 'WebSite', name: 'ContentAnonymity', url: SITE },
      about: nicheName,
      dateModified: enrichment.lastReviewed,
    };
    return wrapRoot({
      h1: meta.h1,
      lead: n?.description || meta.description,
      crumbs: [
        { name: 'Home', href: '/' },
        { name: 'Niches', href: '/resources/niches' },
        { name: truncate(meta.h1, 40), href: route },
      ],
      jsonLd: `${nicheFaqJsonLd(enrichment.faq)}<script type="application/ld+json">${JSON.stringify(webPageLd)}</script>`,
      mainHtml: `<article>
        <p><em>${metaBits}</em></p>
        <h2>Why ${escapeHtml(nicheName)} works for faceless creators</h2>
        <p>${escapeHtml(n?.description || meta.description)}</p>
        ${audienceHtml}
        ${focusHtml}
        <h2>Privacy fit for ${escapeHtml(nicheName)}</h2>
        <p>${escapeHtml(enrichment.privacyFit)}</p>
        ${ideasHtml}
        ${monetizationHtml}
        ${toolsHtml}
        ${risksHtml}
        <h2>Starter checklist for ${escapeHtml(nicheName)}</h2>
        <ol>${checklistHtml}</ol>
        <h2>Week-one publishing plan for ${escapeHtml(nicheName)}</h2>
        <ol>${weekHtml}</ol>
        ${longFormHtml}
        <h2>FAQ about ${escapeHtml(nicheName)}</h2>
        <dl>${faqHtml}</dl>
        <p>${escapeHtml(enrichment.qualitySummary)}</p>
        <h2>Next steps for ${escapeHtml(nicheName)}</h2>
        <ul>
          ${guideLinks}
          <li><a href="/faceless-content/youtube">Read the Faceless YouTube hub</a></li>
          <li><a href="/getting-started">Getting started</a></li>
        </ul>
      </article>
      <h2>Related niches${n?.categoryName ? ` in ${escapeHtml(n.categoryName)}` : ''}</h2>
      ${linkList(related)}
      <p><a href="/resources/niches">Back to the full niche database</a> · <a href="/tools/all">Creator tools</a></p>`,
    });
  }

  if (route === '/faceless-content/youtube') {
    const yt = articles.filter((a) => /youtube|faceless/i.test(`${a.slug} ${a.title}`)).slice(0, 20);
    return wrapRoot({
      h1: meta.h1,
      lead: 'Guides and strategies for faceless YouTube channels.',
      crumbs: [
        { name: 'Home', href: '/' },
        { name: 'Faceless Content', href: '/faceless-content' },
        { name: 'YouTube', href: '/faceless-content/youtube' },
      ],
      mainHtml: `${linkList(
        yt.map((a) => ({ href: `/blog/${a.slug}`, label: a.title, excerpt: a.excerpt })),
      )}
      <h2>Related platform guides</h2>
      ${linkList(
        guides
          .filter((g) => /youtube/i.test(`${g.slug} ${g.title} ${g.platform || ''}`))
          .map((g) => ({ href: `/platform-guides/${g.slug}`, label: g.title })),
      )}`,
    });
  }

  if (route === '/faceless-content/monetization') {
    const mon = articles.filter((a) => /monetiz|adsense|affiliate|cpm|revenue/i.test(`${a.slug} ${a.title}`));
    return wrapRoot({
      h1: meta.h1,
      lead: 'Ways to monetize faceless channels beyond a single ad network.',
      crumbs: [
        { name: 'Home', href: '/' },
        { name: 'Faceless Content', href: '/faceless-content' },
        { name: 'Monetization', href: '/faceless-content/monetization' },
      ],
      mainHtml: linkList(
        mon.map((a) => ({ href: `/blog/${a.slug}`, label: a.title, excerpt: a.excerpt })),
      ),
    });
  }

  const blog = route.match(/^\/blog\/([^/]+)$/);
  if (blog) {
    const a = articlesBySlug.get(blog[1]);
    const rawContent = a?.content ?? a?.excerpt ?? '';
    const contentHtml = articleContentToHtml(rawContent);
    const clusterRelated = relatedPathsFor(route, 8);
    const articleIdx = articles.findIndex((x) => x.slug === blog[1]);
    const neighborRelated = [];
    if (articles.length > 1 && articleIdx >= 0) {
      for (let step = 1; step <= 8 && neighborRelated.length < 8; step++) {
        const other = articles[(articleIdx + step) % articles.length];
        if (other.slug !== blog[1]) {
          neighborRelated.push({ href: `/blog/${other.slug}`, label: other.title });
        }
      }
    }
    const related = [...clusterRelated];
    for (const r of neighborRelated) {
      if (related.length >= 10) break;
      if (!related.some((x) => x.href === r.href)) related.push(r);
    }
    const labelByHref = new Map(
      articles.map((x) => [`/blog/${x.slug}`, x.title]),
    );
    const relatedLabeled = related.map((r) => ({
      href: r.href,
      label: labelByHref.get(r.href) || r.label,
    }));
    const oppText =
      typeof rawContent === 'string'
        ? rawContent
        : rawContent
          ? JSON.stringify(rawContent)
          : '';
    const oppLinks = linkOpportunitiesForText(`${a?.title || ''} ${a?.excerpt || ''} ${oppText}`, {
      excludePath: route,
      limit: 4,
    });
    const published = a?.publishedAt || a?.createdAt;
    const modified = a?.updatedAt || published;
    const toIso = (n) => (typeof n === 'number' ? new Date(n).toISOString() : undefined);
    const toolCta =
      oppLinks.length > 0
        ? `<h2>Recommended tools for this topic</h2>${linkList(oppLinks)}`
        : `<p><a href="/tools/calculator">Next step: try the Profitability Calculator</a> · <a href="/tools/niche-quiz">or the Niche Finder Quiz</a> · <a href="/tools/seo-audit">SEO Audit</a></p>`;
    return wrapRoot({
      h1: meta.h1,
      lead: a?.excerpt || '',
      crumbs: [
        { name: 'Home', href: '/' },
        { name: 'Blog', href: '/blog' },
        { name: truncate(meta.h1, 48), href: route },
      ],
      jsonLd: articleJsonLd({
        headline: meta.h1,
        description: meta.description,
        path: route,
        datePublished: toIso(published),
        dateModified: toIso(modified),
      }),
      mainHtml: `<article>${contentHtml || `<p>${escapeHtml(a?.excerpt || 'Article content loading…')}</p>`}</article>
      <h2>Related Guides &amp; Articles</h2>
      ${linkList(relatedLabeled)}
      ${toolCta}
      <p>Authoritative references: <a href="https://support.google.com/youtube/answer/72851" rel="noopener" target="_blank">YouTube Partner Program</a>, <a href="https://www.tiktok.com/creators" rel="noopener" target="_blank">TikTok Creators</a>, <a href="https://creators.instagram.com/" rel="noopener" target="_blank">Instagram Creators</a>.</p>`,
    });
  }

  const guide = route.match(/^\/platform-guides\/([^/]+)$/);
  if (guide) {
    const g = guidesBySlug.get(guide[1]);
    const rawText = typeof g?.content === 'string' ? g.content : g?.excerpt || '';
    const contentHtml = markdownToHtml(rawText);
    const clusterRelated = relatedPathsFor(route, 5);
    const fallbackRelated = guides
      .filter((x) => x.slug !== guide[1])
      .slice(0, 5)
      .map((x) => ({ href: `/platform-guides/${x.slug}`, label: x.title }));
    const related = clusterRelated.length ? clusterRelated : fallbackRelated;
    const oppLinks = linkOpportunitiesForText(`${g?.title || ''} ${g?.excerpt || ''} ${rawText}`, {
      excludePath: route,
      limit: 3,
    });
    return wrapRoot({
      h1: meta.h1,
      lead: g?.excerpt || '',
      crumbs: [
        { name: 'Home', href: '/' },
        { name: 'Platform Guides', href: '/platform-guides' },
        { name: truncate(meta.h1, 48), href: route },
      ],
      mainHtml: `<article>${contentHtml || `<p>${escapeHtml(g?.excerpt || 'Guide content loading…')}</p>`}</article>
      <h2>Related Guides &amp; Articles</h2>
      ${linkList(related)}
      ${
        oppLinks.length
          ? `<h2>Tools that pair with this guide</h2>${linkList(oppLinks)}`
          : ''
      }
      <p><a href="/blog">Browse the blog</a> · <a href="/faceless-content">Faceless Content Hub</a> · <a href="/tools/all">Creator tools</a></p>`,
    });
  }

  const tool = TOOL_DEFS.find((t) => t.path === route);
  if (tool) {
    const siblingTools = TOOL_DEFS.filter((t) => t.path !== tool.path && t.path !== '/tools/all').map(
      (t) => ({ href: t.path, label: t.title, excerpt: t.description }),
    );
    const faqHtml = tool.faqs?.length
      ? `<h2>FAQ</h2><dl>${tool.faqs
          .map(
            ([q, a]) =>
              `<dt>${escapeHtml(q)}</dt><dd>${escapeHtml(a)}</dd>`,
          )
          .join('\n')}</dl>`
      : '';
    return wrapRoot({
      h1: meta.h1,
      lead: tool.description,
      crumbs: [
        { name: 'Home', href: '/' },
        { name: 'Tools', href: '/tools/all' },
        { name: tool.title, href: tool.path },
      ],
      jsonLd: `${toolAppJsonLd(tool)}${toolFaqJsonLd(tool)}`,
      mainHtml: `<h2>What this tool helps you decide</h2>
      <p>${escapeHtml(tool.longCopy || tool.description)}</p>
      <p>Use the interactive controls after the page loads. Pair results with a niche from the database and a platform playbook before you publish.</p>
      ${faqHtml}
      <h2>Related tools</h2>
      ${linkList(siblingTools)}
      <h2>Related resources</h2>
      ${linkList([
        { href: '/blog', label: 'Faceless content blog' },
        { href: '/resources/niches', label: 'Niche database' },
        { href: '/getting-started', label: 'Getting started guide' },
        { href: '/faceless-content', label: 'Faceless Content Hub' },
        { href: '/platform-guides', label: 'Platform guides' },
        { href: '/tools/all', label: 'All creator tools' },
      ])}`,
    });
  }

  if (AUTH_NOINDEX.has(route)) {
    const isAppShell = route.startsWith('/dashboard') || route === '/creator-studio' || route === '/checkout';
    return wrapRoot({
      h1: meta.h1,
      lead: meta.description,
      crumbs: [
        { name: 'Home', href: '/' },
        { name: meta.h1, href: route },
      ],
      mainHtml: isAppShell
        ? `<p>This area requires a signed-in ContentAnonymity account and is not intended for search indexing.</p>
      <p><a href="/auth/login">Sign in</a> · <a href="/getting-started">Getting started</a> · <a href="/tools/all">Creator tools</a> · <a href="/">Home</a></p>`
        : `<p>This page is for account authentication only and is not intended for search indexing.</p>
      <p><a href="/">Return home</a> · <a href="/getting-started">Getting started</a> · <a href="/tools/niche-quiz">Niche Finder Quiz</a></p>`,
    });
  }

  const anonymitySpokes = {
    '/guides/anonymous-youtube-channel-setup': `<article>
      <p><em>Last verified 2026-12-09 · Anonymity spoke</em></p>
      <h2>Privacy-first YouTube setup</h2>
      <p>Use a brand-only channel identity, dedicated email, and separate browser profile. Faceless formats (screen, B-roll, animation, VO) work without a face—while monetization and appeals may still require private identity verification.</p>
      <h2>Account hygiene checklist</h2>
      <ul>
        <li>Dedicated creator email and brand username</li>
        <li>2FA with offline recovery codes</li>
        <li>No personal photos, workplace, or precise location on-camera</li>
        <li>Separate device/browser profile from personal Google use</li>
      </ul>
      <h2>AI disclosure caution</h2>
      <p>Follow current YouTube guidance on altered or synthetic content. Prefer human editing and original value. See the <a href="/guides/faceless-ai-policy-watch">Faceless &amp; AI Policy Watch</a>.</p>
      <h2>Next steps</h2>
      <ul>
        <li><a href="/how-to-create-content-anonymously">Anonymity pillar</a></li>
        <li><a href="/guides/anonymous-tiktok-setup">Anonymous TikTok setup</a></li>
        <li><a href="/guides/anonymous-instagram-setup">Anonymous Instagram setup</a></li>
        <li><a href="/guides/anonymous-payouts-for-creators">Anonymous payouts</a></li>
        <li><a href="/tools/niche-quiz">Niche Finder Quiz</a></li>
      </ul>
    </article>`,
    '/guides/anonymous-tiktok-setup': `<article>
      <p><em>Last verified 2026-12-09 · Anonymity spoke</em></p>
      <h2>What anonymous TikTok looks like</h2>
      <p>No face, no real name in the brand, and no easy doxxing signals in bio or comments. Ads/appeals may still need private identity—plan both layers.</p>
      <h2>Faceless formats</h2>
      <p>Text hooks with VO, screen demos, checklist carousels exported to video, and B-roll explainers. Batch scripts; one idea per post.</p>
      <h2>AI labelling caution</h2>
      <p>Avoid mass identical spam. Follow <a href="https://www.tiktok.com/creators" rel="noopener" target="_blank">TikTok Creators</a> guidance and our <a href="/guides/faceless-ai-policy-watch">Policy Watch</a>.</p>
      <h2>Next steps</h2>
      <ul>
        <li><a href="/how-to-create-content-anonymously">Anonymity pillar</a></li>
        <li><a href="/guides/anonymous-instagram-setup">Anonymous Instagram setup</a></li>
        <li><a href="/platform-guides/tiktok-faceless-virality">TikTok faceless guide</a></li>
        <li><a href="/tools/niche-quiz">Niche Finder Quiz</a></li>
      </ul>
    </article>`,
    '/guides/anonymous-instagram-setup': `<article>
      <p><em>Last verified 2026-12-09 · Anonymity spoke</em></p>
      <h2>What anonymous Instagram looks like</h2>
      <p>Brand-only Reels, carousels, text-led posts, and overhead demos without a face. Keep Stories and Highlights free of personal identifiers.</p>
      <h2>Account hygiene checklist</h2>
      <ul>
        <li>Dedicated email and brand username</li>
        <li>Separate profile from personal Facebook/Instagram</li>
        <li>2FA on; no workplace or precise location in posts</li>
        <li>Avoid linking personal TikTok/YouTube unless intentional</li>
      </ul>
      <h2>AI and Meta caution</h2>
      <p>Follow <a href="https://creators.instagram.com/" rel="noopener" target="_blank">Instagram Creators</a> guidance; disclose when required. See <a href="/guides/faceless-ai-policy-watch">Faceless &amp; AI Policy Watch</a>.</p>
      <h2>First 14 days</h2>
      <ol>
        <li>Shortlist a niche with the <a href="/tools/niche-quiz">Niche Quiz</a></li>
        <li>Publish 5–7 Reels or carousels with one template</li>
        <li>Reply without revealing personal details</li>
        <li>Promote only after a repeatable hook → value → CTA</li>
      </ol>
      <h2>Next steps</h2>
      <ul>
        <li><a href="/how-to-create-content-anonymously">Anonymity pillar</a></li>
        <li><a href="/guides/anonymous-tiktok-setup">Anonymous TikTok setup</a></li>
        <li><a href="/platform-guides/instagram-faceless-aesthetic">Instagram aesthetic guide</a></li>
        <li><a href="/guides/anonymous-payouts-for-creators">Anonymous payouts</a></li>
      </ul>
    </article>`,
    '/guides/anonymous-payouts-for-creators': `<article>
      <p><em>Last verified 2026-12-09 · Anonymity spoke</em></p>
      <h2>Privacy vs KYC reality</h2>
      <p>Audience-facing anonymity is different from payment compliance. Ads, Stripe, PayPal, and tax rails often require real identity privately. Avoid fake-identity shortcuts.</p>
      <h2>Practical posture</h2>
      <ul>
        <li>Separate brand public identity from legal payee identity</li>
        <li>Document disclosures and keep records for tax</li>
        <li>Prefer legitimate business structures over grey-market workarounds</li>
      </ul>
      <h2>Next steps</h2>
      <ul>
        <li><a href="/how-to-create-content-anonymously">Anonymity pillar</a></li>
        <li><a href="/tools/calculator">Profitability Calculator</a></li>
        <li><a href="/guides/faceless-ai-policy-watch">Policy Watch</a></li>
      </ul>
    </article>`,
    '/guides/faceless-ai-policy-watch': `<article>
      <p><em>Living hub · Last verified 2026-12-09</em></p>
      <h2>Why this hub exists</h2>
      <p>Faceless and AI-assisted creators face changing labelling, authenticity, and spam rules on YouTube, TikTok, and Meta. This hub tracks dated notes and primary sources—not legal advice.</p>
      <h2>Related setup spokes</h2>
      <ul>
        <li><a href="/guides/anonymous-youtube-channel-setup">Anonymous YouTube setup</a></li>
        <li><a href="/guides/anonymous-tiktok-setup">Anonymous TikTok setup</a></li>
        <li><a href="/guides/anonymous-instagram-setup">Anonymous Instagram setup</a></li>
        <li><a href="/how-to-create-content-anonymously">How to create content anonymously</a></li>
      </ul>
    </article>`,
    '/guides/pen-name-legal-basics-for-creators': `<article>
      <p><em>Last verified 2026-12-09 · Not legal advice</em></p>
      <h2>Public brand vs private legal identity</h2>
      <p>A pen name is the audience-facing brand. Payments, ads, and contracts still need a real legal identity privately. Keep that mapping offline.</p>
      <h2>Checklist</h2>
      <ol>
        <li>Distinct brand, not your legal name</li>
        <li>Secure handles/domain first</li>
        <li>Dedicated creator email</li>
        <li>Contracts/payouts via correct legal entity</li>
      </ol>
      <p><a href="/guides/doxxing-prevention-for-creators">Doxxing prevention</a> · <a href="/guides/anonymous-payouts-for-creators">Anonymous payouts</a> · <a href="/how-to-create-content-anonymously">Anonymity pillar</a></p>
    </article>`,
    '/guides/doxxing-prevention-for-creators': `<article>
      <p><em>Last verified 2026-12-09 · Not legal or safety advice</em></p>
      <h2>Highest-yield leak sources</h2>
      <ul>
        <li>Cross-linking personal and brand accounts</li>
        <li>Reused old usernames</li>
        <li>WHOIS, invoices, shipping addresses</li>
        <li>B-roll and Stories location leaks</li>
        <li>Photo/video metadata</li>
      </ul>
      <h2>Prevention</h2>
      <p>Separate brand accounts, strip EXIF, sanitize B-roll, and review <a href="/privacy/threat-models">threat models</a> for your profile.</p>
      <p><a href="/guides/pen-name-legal-basics-for-creators">Pen name basics</a> · <a href="/how-to-create-content-anonymously">Anonymity pillar</a></p>
    </article>`,
    '/privacy/threat-models': `<article>
      <p><em>Educational threat models · anonymity is not absolute</em></p>
      <h2>Profiles covered</h2>
      <ul>
        <li>Faceless YouTuber — voice, metadata, AdSense identity</li>
        <li>Anonymous blogger — WHOIS, CMS, comments</li>
        <li>TikTok creator — biometrics, watermarks, payouts</li>
        <li>Newsletter operator — ESP and payment processors</li>
        <li>AI persona creator — prompt logs and synthetic disclosure</li>
      </ul>
      <p>Full risk/control cards load on the interactive page. Continue with <a href="/guides/doxxing-prevention-for-creators">doxxing prevention</a> and the <a href="/how-to-create-content-anonymously">anonymity pillar</a>.</p>
    </article>`,
    '/guides/voice-anonymization-for-creators': `<article>
      <p><em>Last verified 2026-12-09</em></p>
      <h2>Reduce voice linkability</h2>
      <p>Prefer distinct TTS personas over cloning your natural voice. Keep scripts free of personal anecdotes and follow synthetic-media labelling where required.</p>
      <p><a href="/guides/ai-avatar-vs-voice-only">AI avatar vs voice-only</a> · <a href="/guides/faceless-ai-policy-watch">Policy Watch</a> · <a href="/privacy/threat-models">Threat models</a></p>
    </article>`,
    '/guides/ai-avatar-vs-voice-only': `<article>
      <p><em>Last verified 2026-12-09</em></p>
      <h2>Pick a format that fits privacy</h2>
      <p>Voice-only + B-roll is simpler for most beginners. AI avatars add host branding but more disclosure and quality scrutiny—start simple, then upgrade.</p>
      <p><a href="/guides/voice-anonymization-for-creators">Voice anonymization</a> · <a href="/guides/faceless-ai-policy-watch">Policy Watch</a> · <a href="/tools/niche-quiz">Niche Quiz</a></p>
    </article>`,
  };
  if (anonymitySpokes[route]) {
    return wrapRoot({
      h1: meta.h1,
      lead: meta.description,
      crumbs: [
        { name: 'Home', href: '/' },
        { name: 'Create Anonymously', href: '/how-to-create-content-anonymously' },
        { name: truncate(meta.h1, 40), href: route },
      ],
      mainHtml: anonymitySpokes[route],
    });
  }

  // Generic static / marketing page — richer crawlable copy for Low Content scores
  const hubExtras = {
    '/': `<h2>What you can do here</h2>
      <p>ContentAnonymity teaches privacy-first faceless content: YouTube automation, TikTok and Instagram formats, monetization without relying on a single ad network, and free planning tools. Start with Getting Started, then pick a platform hub and a niche.</p>
      <h2>Start with these hubs</h2>`,
    '/getting-started': `<h2>Your first week</h2>
      <p>Choose a niche, pick one platform, draft a simple content system, and validate monetization paths before you scale tooling. Use the quiz and calculator to avoid guessing.</p>
      <h2>Core resources</h2>`,
    '/start-here': `<h2>Beginner path</h2>
      <p>Take the orientation quiz, pick one niche, then follow Getting Started and a platform guide. Use Creator Roadmap when you want a staged plan.</p>
      <h2>Next steps</h2>`,
    '/creator-roadmap': `<h2>What you get</h2>
      <p>A staged plan from niche selection to monetization milestones for anonymous creators. Pair with Opportunity Finder and Monetization Matcher after you choose a niche.</p>
      <h2>Related tools</h2>`,
    '/opportunity-finder': `<h2>How to use it</h2>
      <p>Generate hooks and content angles for your niche, then validate with Trend Scanner and a platform playbook before you batch-produce.</p>
      <h2>Related</h2>`,
    '/monetization-matcher': `<h2>How to use it</h2>
      <p>Match revenue paths to your niche and stage — affiliates, products, memberships, and ads — then model numbers in the Profitability Calculator.</p>
      <h2>Related</h2>`,
    '/about': `<h2>Editorial methodology</h2>
      <p>We publish practical, privacy-first education for anonymous creators. Guides emphasize verifiable workflows, platform policy awareness, update dates, and sustainable monetization—not hype. Corrections and affiliate disclosures live on our Trust &amp; Safety page.</p>
      <h2>Explore the library</h2>`,
    '/trust-and-safety': `<h2>Our commitments</h2>
      <p>Editorial independence, responsible AI use, copyright respect, transparent affiliate relationships, income disclaimers, and creator privacy. Read each policy section below after the page loads.</p>
      <h2>Related</h2>`,
    '/contact': `<h2>How to reach us</h2>
      <p>Use this page for support, partnerships, and editorial questions. For product how-tos, start with Getting Started and the Faceless Content Hub.</p>
      <h2>Helpful links</h2>`,
    '/faceless-content': `<h2>Faceless content pillars</h2>
      <p>This hub connects YouTube, monetization, AI workflows, and quality control so you can build a channel without showing your face—while staying aligned with platform rules.</p>
      <h2>Go deeper</h2>`,
    '/how-to-create-content-anonymously': `<h2>Anonymity Ladder</h2>
      <p>Climb only as high as your threat model requires: faceless-but-linked → pen name → operational separation → payment-aware anonymity → high-threat posture. Pair with identity checklists, platform policy notes, and a 30-day launch plan on the interactive page.</p>
      <h2>Continue with</h2>`,
  };
  const intro = hubExtras[route] || `<h2>Explore related guides</h2>
    <p>${escapeHtml(meta.description)}</p>`;

  return wrapRoot({
    h1: meta.h1,
    lead: meta.description,
    crumbs: [
      { name: 'Home', href: '/' },
      { name: meta.h1, href: route === '/' ? '/' : route },
    ],
    mainHtml: `${intro}
    ${linkList([
      { href: '/blog', label: 'Blog & guides' },
      { href: '/learning-paths', label: 'Learning paths' },
      { href: '/platform-guides', label: 'Platform guides' },
      { href: '/how-to-create-content-anonymously', label: 'How to create content anonymously' },
      { href: '/guides/anonymous-youtube-channel-setup', label: 'Anonymous YouTube setup' },
      { href: '/guides/anonymous-tiktok-setup', label: 'Anonymous TikTok setup' },
      { href: '/guides/anonymous-instagram-setup', label: 'Anonymous Instagram setup' },
      { href: '/guides/pen-name-legal-basics-for-creators', label: 'Pen name legal basics' },
      { href: '/guides/doxxing-prevention-for-creators', label: 'Doxxing prevention' },
      { href: '/guides/voice-anonymization-for-creators', label: 'Voice anonymization' },
      { href: '/guides/ai-avatar-vs-voice-only', label: 'AI avatar vs voice-only' },
      { href: '/privacy/threat-models', label: 'Privacy threat models' },
      { href: '/guides/anonymous-payouts-for-creators', label: 'Anonymous payouts for creators' },
      { href: '/guides/faceless-ai-policy-watch', label: 'Faceless & AI Policy Watch' },
      { href: '/resources/100-faceless-content-niches', label: '100+ faceless niches guide' },
      { href: '/faceless-content', label: 'Faceless Content Hub' },
      { href: '/faceless-content/youtube', label: 'Faceless YouTube hub' },
      { href: '/faceless-content/monetization', label: 'Monetization hub' },
      { href: '/faceless-content/ai-workflows', label: 'AI workflows' },
      { href: '/faceless-content/quality-control', label: 'Quality control' },
      { href: '/tools/all', label: 'Creator tools' },
      { href: '/resources/niches', label: 'Niche database' },
      { href: '/getting-started', label: 'Getting started' },
      { href: '/learning/case-studies', label: 'Case studies' },
      { href: '/tools/calculator', label: 'Profitability calculator' },
      { href: '/tools/niche-quiz', label: 'Niche finder quiz' },
      { href: '/tools/seo-audit', label: 'SEO audit tool' },
      { href: '/tools/keyword-research', label: 'Keyword research' },
      { href: '/tools/backlink-checker', label: 'Backlink checker' },
      { href: '/tools/performance', label: 'Performance monitor' },
      { href: '/tools/script-generator', label: 'Script generator' },
      { href: '/tools/trend-scanner', label: 'Trend scanner' },
      { href: '/start-here', label: 'Start here' },
      { href: '/creator-roadmap', label: 'Creator roadmap' },
      { href: '/opportunity-finder', label: 'Opportunity finder' },
      { href: '/monetization-matcher', label: 'Monetization matcher' },
      { href: '/starter-kit', label: 'Starter kit' },
      { href: '/templates/faceless-youtube-script-template', label: 'YouTube script template' },
      { href: '/compare/best-ai-video-generators-for-faceless-content', label: 'AI video generator comparison' },
      { href: '/trust-and-safety', label: 'Trust & safety' },
    ])}`,
  });
}

function writeRouteHtml(route, html) {
  if (route === '/') {
    fs.writeFileSync(path.join(dist, 'index.html'), html, 'utf8');
    return;
  }
  const dir = path.join(dist, route.slice(1));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
}

function injectRoot(shell, bodyHtml) {
  if (!/<div id="root"[^>]*>[\s\S]*?<\/div>/i.test(shell)) {
    throw new Error('Could not find <div id="root"> in shell HTML');
  }
  return shell.replace(
    /<div id="root"[^>]*>[\s\S]*?<\/div>/i,
    `<div id="root">${bodyHtml}</div>`,
  );
}

async function fetchConvexData() {
  const convexUrl =
    process.env.VITE_CONVEX_URL ||
    process.env.CONVEX_URL ||
    'https://fabulous-roadrunner-783.convex.cloud';
  const client = new ConvexHttpClient(convexUrl);
  const [rawArticles, rawGuides, rawNiches] = await Promise.all([
    client.query(api.articles.listAllVisible, { limit: 2000 }),
    client.query(api.platformGuides.list, { limit: 500 }),
    client.query(api.niches.list, {}),
  ]);
  let articles = (rawArticles || []).filter(isCanonicalArticle);
  const guides = (rawGuides || []).filter(isCanonicalGuide);
  const niches = Array.isArray(rawNiches) ? rawNiches : [];

  // Hydrate short/empty bodies via getBySlug (list payloads are sometimes truncated)
  const needBody = articles.filter((a) => countArticleWords(a.content) < MIN_ARTICLE_WORDS).slice(0, 120);
  if (needBody.length) {
    const enriched = await Promise.all(
      needBody.map(async (a) => {
        try {
          const full = await client.query(api.articles.getBySlug, { slug: a.slug });
          if (full?.content != null) {
            return {
              ...a,
              content: full.content,
              excerpt: full.excerpt || a.excerpt,
              seoTitle: full.seoTitle || a.seoTitle,
              metaDescription: full.metaDescription || a.metaDescription,
              wordCount: full.wordCount ?? a.wordCount,
            };
          }
        } catch {
          /* keep list row */
        }
        return a;
      }),
    );
    const bySlug = new Map(enriched.map((a) => [a.slug, a]));
    articles = articles.map((a) => bySlug.get(a.slug) || a);
  }

  // Drop thin stubs after hydration so prerender/sitemap only keep substantial posts.
  const before = articles.length;
  articles = articles.filter(isSubstantialArticle);
  if (before !== articles.length) {
    console.log(`Articles for SEO: kept ${articles.length}/${before} substantial (≥${MIN_ARTICLE_WORDS} words)`);
  }

  return { articles, guides, niches, convexUrl };
}

function appendNichesToSitemap(nicheSlugs) {
  if (!fs.existsSync(sitemapPath) || !nicheSlugs.length) return;
  let xml = fs.readFileSync(sitemapPath, 'utf8');
  const today = new Date().toISOString().slice(0, 10);
  const additions = [];
  // Include all prerendered niche slugs (was capped at 80 — left many niches
  // "Crawled - currently not indexed" without sitemap discovery support).
  for (const slug of nicheSlugs) {
    const loc = `${SITE}/niches/${slug}`;
    if (xml.includes(`<loc>${loc}</loc>`)) continue;
    additions.push(`  <url>
    <loc>${loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`);
  }
  if (!additions.length) return;
  xml = xml.replace('</urlset>', `${additions.join('\n')}\n</urlset>`);
  fs.writeFileSync(sitemapPath, xml, 'utf8');
  // Keep dist copy in sync when present
  const distSitemap = path.join(dist, 'sitemap.xml');
  if (fs.existsSync(path.dirname(distSitemap))) {
    fs.writeFileSync(distSitemap, xml, 'utf8');
  }
}

async function main() {
  const shell = loadShell();
  const routes = routesFromSitemap();
  // Still emit HTML for thin/noindex pages (excluded from sitemap) so nginx can serve them.
  for (const thin of THIN_NOINDEX) {
    if (!routes.includes(thin)) routes.push(thin);
  }
  // Always prerender indexable tools (even if sitemap was stale).
  for (const t of TOOL_DEFS) {
    if (!routes.includes(t.path)) routes.push(t.path);
  }
  // Always prerender STATIC_PAGE_META hubs/spokes (GSC 404 fix: nginx serves =404
  // unless dist/<route>/index.html exists — sitemap alone was missing many live routes).
  for (const path of Object.keys(STATIC_PAGE_META)) {
    if (!routes.includes(path)) routes.push(path);
  }
  // Always prerender auth shells with noindex (A5) so /auth/* never inherits homepage head.
  for (const auth of AUTH_NOINDEX) {
    if (!routes.includes(auth)) routes.push(auth);
  }

  let articles = [];
  let guides = [];
  let rawNiches = [];
  try {
    const data = await fetchConvexData();
    articles = data.articles;
    guides = data.guides;
    rawNiches = data.niches;
    console.log(
      `Convex OK (${data.convexUrl}): ${articles.length} articles, ${guides.length} guides, ${rawNiches.length} niches`,
    );
  } catch (err) {
    console.warn('⚠️ Convex fetch failed — writing head+hub stubs only:', err?.message || err);
  }

  const fallbackNiches = loadFallbackNicheRecords();
  // Public niche URLs = bundled slug dataset only (never Convex document ids)
  const niches = normalizeNichesForSeo(rawNiches, fallbackNiches).filter((n) =>
    fallbackNiches.some((f) => f.slug === n.slug),
  );
  console.log(`Niches for SEO: ${niches.length} slug URLs (fallback canonical)`);

  for (const n of niches) {
    const r = `/niches/${n.slug}`;
    if (!routes.includes(r)) routes.push(r);
  }
  appendNichesToSitemap(niches.map((n) => n.slug));

  // Case-study detail pages are indexable content (7 fallback records) — always
  // prerender them so nginx serves 200 instead of 404 (GSC "Not found (404)" fix).
  const caseStudies = loadCaseStudyRecords();
  for (const cs of caseStudies) {
    const r = `/learning/case-studies/${cs.slug}`;
    if (!routes.includes(r)) routes.push(r);
  }
  console.log(`Case studies for SEO: ${caseStudies.length} detail URLs`);

  console.log(`Prerender: ${routes.length} routes (${THIN_NOINDEX.size} thin/noindex included)`);

  const articlesBySlug = new Map(articles.map((a) => [a.slug, a]));
  const guidesBySlug = new Map(guides.map((g) => [g.slug, g]));
  const nichesBySlug = new Map(niches.map((n) => [n.slug, n]));
  const caseStudiesBySlug = new Map(caseStudies.map((c) => [c.slug, c]));
  const ctx = { articles, guides, niches, articlesBySlug, guidesBySlug, nichesBySlug, caseStudies, caseStudiesBySlug };

  let written = 0;
  for (const route of routes) {
    const meta = metaForRoute(route, articlesBySlug, guidesBySlug, nichesBySlug, caseStudiesBySlug);
    const body = bodyForRoute(route, meta, ctx);
    let html = applyHead(shell, meta);
    if (THIN_NOINDEX.has(route) || AUTH_NOINDEX.has(route)) {
      html = replaceNamedMeta(html, 'robots', 'noindex, follow');
    }
    html = injectRoot(html, body);
    // Remove homepage-only noscript duplicate H1 on inner routes
    if (route !== '/') {
      html = html.replace(/<noscript>[\s\S]*?<\/noscript>/i, '');
    }
    writeRouteHtml(route, html);
    written++;
  }

  // T1.3 — static 404.html (nginx error_page / host 404)
  const notFoundBody = wrapRoot({
    h1: 'Page Not Found',
    lead: 'This URL does not exist. Try one of these hubs instead.',
    crumbs: [
      { name: 'Home', href: '/' },
      { name: '404', href: '/404' },
    ],
    mainHtml: linkList([
      { href: '/blog', label: 'Blog & guides' },
      { href: '/platform-guides', label: 'Platform guides' },
      { href: '/tools/all', label: 'Creator tools' },
      { href: '/getting-started', label: 'Getting started' },
      { href: '/resources/niches', label: 'Niche database' },
    ]),
  });
  let notFoundHtml = applyHead(shell, {
    title: brandTitle('404 - Page Not Found'),
    description: 'The page you requested was not found. Explore faceless content guides and tools on ContentAnonymity.',
    canonical: `${SITE}/404`,
    type: 'website',
  });
  notFoundHtml = replaceNamedMeta(notFoundHtml, 'robots', 'noindex, follow');
  notFoundHtml = injectRoot(notFoundHtml, notFoundBody);
  notFoundHtml = notFoundHtml.replace(/<noscript>[\s\S]*?<\/noscript>/i, '');
  fs.writeFileSync(path.join(dist, '404.html'), notFoundHtml, 'utf8');
  console.log(`✅ Prerendered ${written} HTML files under dist/ (+ 404.html)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
