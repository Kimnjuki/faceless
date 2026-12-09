/**
 * Summarize SiteOne Crawler JSON into actionable SEO/tech findings.
 *
 * Usage:
 *   node scripts/analyze-siteone-crawl.mjs path/to/output.json
 */
import fs from 'fs';
import path from 'path';

const input = process.argv[2];
if (!input || !fs.existsSync(input)) {
  console.error('Usage: node scripts/analyze-siteone-crawl.mjs <siteone-output.json>');
  process.exit(1);
}

const j = JSON.parse(fs.readFileSync(input, 'utf8'));
const seo = j.tables?.seo?.rows || [];
const bp = j.tables?.['best-practices']?.rows || [];
const a11y = j.tables?.accessibility?.rows || [];
const redirects = j.tables?.redirects?.rows || [];
const notFound = j.tables?.['404']?.rows || [];

const thinBlogs = seo.filter(
  (r) => r.urlPathAndQuery?.startsWith('/blog/') && Number(r.headingsCount) <= 3,
);
const truncatedTitles = seo.filter((r) => String(r.title || '').includes('…'));
const niches = seo.filter((r) => r.urlPathAndQuery?.startsWith('/niches/'));

const summary = {
  source: path.basename(input),
  crawledAt: j.crawler?.executedAt || null,
  htmlPages: seo.length,
  redirects: redirects.length,
  http404: notFound.length,
  truncatedTitles: truncatedTitles.length,
  thinBlogHeadingTrees: thinBlogs.length,
  niches: niches.length,
  bestPractices: bp,
  accessibility: a11y,
  sampleThinBlogs: thinBlogs.slice(0, 10).map((r) => r.urlPathAndQuery),
  sampleTruncatedTitles: truncatedTitles.slice(0, 10).map((r) => ({
    path: r.urlPathAndQuery,
    title: r.title,
  })),
  remediation: [
    'Prerender structured article JSON (intro/sections) as real H2 HTML — not escaped JSON dump.',
    'Keep SERP titles ≤60 with brand suffix; prefer short seoTitle over mid-word ellipsis.',
    'Add aria-label on icon-only buttons (refresh/clear filters).',
    'Force Coolify rebuild after prerender fixes so crawlers see new HTML.',
  ],
};

const outPath = input.replace(/\.json$/i, '.findings.json');
fs.writeFileSync(outPath, JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
console.log(`\nWrote ${outPath}`);
