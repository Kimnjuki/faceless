/**
 * Dynamic Sitemap Generator
 *
 * Fetches dynamic routes from Convex HTTP API when CONVEX_SITE_URL is set.
 * Otherwise uses static routes only.
 *
 * Usage:
 *   node scripts/generate-sitemap.js
 *
 * Env: CONVEX_SITE_URL (e.g. https://your-deployment.convex.site) or
 *      derive from VITE_CONVEX_URL by replacing .convex.cloud with .convex.site
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env.local') });
dotenv.config({ path: path.join(__dirname, '../.env') });

const SITE_URL = 'https://contentanonymity.com';
const SITEMAP_PATH = path.join(__dirname, '../public/sitemap.xml');

/** Thin/placeholder routes — kept on site with noindex, omitted from sitemap (T4.3).
 *
 * 2026-11-26 GSC remediation: /news and /learning-paths were removed from this set.
 * Both are now indexable (see THIN_NOINDEX in scripts/prerender-routes.mjs) and are
 * linked from the header/footer nav, so they must be discoverable in the sitemap.
 *
 * 2026-11-26 GSC "Not found (404)" remediation: /learning/resources was also removed —
 * it renders 6 static resources + Convex templates/assets + an email opt-in and is now
 * linked from the footer. */
const SITEMAP_EXCLUDED = new Set([
  '/products/all',
  '/community/challenges',
  '/community/events',
  '/community/members',
  '/learning/workshops',
  '/resources/templates',
]);

const staticRoutes = [
  // Homepage - Highest Priority
  { path: '/', priority: '1.0', changefreq: 'daily' },
  
  // Core Pages - High Priority
  { path: '/getting-started', priority: '0.9', changefreq: 'weekly' },
  { path: '/blog', priority: '0.9', changefreq: 'daily' },
  
  // Tools - High Priority (indexable growth tools)
  { path: '/tools/all', priority: '0.8', changefreq: 'monthly' },
  { path: '/tools/calculator', priority: '0.8', changefreq: 'monthly' },
  { path: '/tools/niche-quiz', priority: '0.8', changefreq: 'monthly' },
  { path: '/tools/seo-audit', priority: '0.8', changefreq: 'monthly' },
  { path: '/tools/keyword-research', priority: '0.8', changefreq: 'monthly' },
  { path: '/tools/backlink-checker', priority: '0.8', changefreq: 'monthly' },
  { path: '/tools/performance', priority: '0.8', changefreq: 'monthly' },
  { path: '/tools/script-generator', priority: '0.8', changefreq: 'monthly' },
  { path: '/tools/trend-scanner', priority: '0.8', changefreq: 'monthly' },

  // Planning hubs (GSC 404 recovery — must return HTTP 200)
  { path: '/start-here', priority: '0.9', changefreq: 'weekly' },
  { path: '/creator-roadmap', priority: '0.8', changefreq: 'monthly' },
  { path: '/opportunity-finder', priority: '0.8', changefreq: 'monthly' },
  { path: '/monetization-matcher', priority: '0.8', changefreq: 'monthly' },
  
  // Learning Resources - High Priority
  { path: '/platform-guides', priority: '0.8', changefreq: 'monthly' },
  { path: '/learning-paths', priority: '0.8', changefreq: 'weekly' },
  { path: '/learning/case-studies', priority: '0.8', changefreq: 'weekly' },
  { path: '/learning/resources', priority: '0.7', changefreq: 'monthly' },
  // News feed (LiveWire) - Convex-backed, refreshed hourly by cron
  { path: '/news', priority: '0.7', changefreq: 'daily' },
  
  // Resources - Medium Priority
  { path: '/resources/niches', priority: '0.7', changefreq: 'monthly' },
  { path: '/starter-kit', priority: '0.8', changefreq: 'monthly' },
  { path: '/templates/faceless-youtube-script-template', priority: '0.7', changefreq: 'monthly' },
  { path: '/compare/best-ai-video-generators-for-faceless-content', priority: '0.7', changefreq: 'monthly' },
  { path: '/trust-and-safety', priority: '0.8', changefreq: 'monthly' },
  { path: '/faceless-content', priority: '0.8', changefreq: 'monthly' },
  { path: '/faceless-content/ai-workflows', priority: '0.7', changefreq: 'monthly' },
  { path: '/faceless-content/quality-control', priority: '0.7', changefreq: 'monthly' },
  { path: '/faceless-content/youtube', priority: '0.7', changefreq: 'monthly' },
  { path: '/faceless-content/monetization', priority: '0.7', changefreq: 'monthly' },
  { path: '/how-to-create-content-anonymously', priority: '0.9', changefreq: 'monthly' },
  { path: '/guides/anonymous-youtube-channel-setup', priority: '0.8', changefreq: 'monthly' },
  { path: '/guides/anonymous-tiktok-setup', priority: '0.8', changefreq: 'monthly' },
  { path: '/guides/anonymous-instagram-setup', priority: '0.8', changefreq: 'monthly' },
  { path: '/guides/anonymous-payouts-for-creators', priority: '0.7', changefreq: 'monthly' },
  { path: '/guides/pen-name-legal-basics-for-creators', priority: '0.7', changefreq: 'monthly' },
  { path: '/guides/doxxing-prevention-for-creators', priority: '0.7', changefreq: 'monthly' },
  { path: '/guides/voice-anonymization-for-creators', priority: '0.7', changefreq: 'monthly' },
  { path: '/guides/ai-avatar-vs-voice-only', priority: '0.7', changefreq: 'monthly' },
  { path: '/guides/faceless-ai-policy-watch', priority: '0.7', changefreq: 'weekly' },
  { path: '/privacy/threat-models', priority: '0.7', changefreq: 'monthly' },
  
  // Legal & trust (AdSense / E-E-A-T)
  { path: '/about', priority: '0.7', changefreq: 'monthly' },
  { path: '/contact', priority: '0.7', changefreq: 'monthly' },
  { path: '/privacy-policy', priority: '0.5', changefreq: 'yearly' },
  { path: '/terms', priority: '0.5', changefreq: 'yearly' },
  // Note: /terms-of-service is intentionally excluded — the page canonicalizes to /terms.
].filter((r) => !SITEMAP_EXCLUDED.has(r.path));

/**
 * Canonical URL hygiene — the sitemap must only publish URLs that are indexable,
 * return HTTP 200, and self-canonicalize. In particular:
 *  - No query strings / hashes / tracking params.
 *  - No URL-unsafe or malformed slugs (spaces, apostrophes, stars, trailing dots).
 *  - No auto-generated CSV-import placeholder rows (guide-<ts>-<rand>).
 *  - No placeholder/category-mislabeled article slugs that canonicalize elsewhere.
 *  - No duplicate URLs (repeated CSV rows for the same slug).
 */
const VALID_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const AUTO_GUIDE_SLUG_RE = /^guide-\d+-[a-z0-9]+$/;
const EXCLUDED_ARTICLE_SLUGS = new Set([
  'workflows',
  'anonymity',
  'faceless-youtube-channel-guide-2026',
]);

function isSitemapEligibleRoute(path) {
  if (typeof path !== 'string' || path.length === 0) return false;
  if (path === '/') return true; // homepage (static route)
  if (path.includes('?') || path.includes('#')) return false;
  const segments = path.split('/').filter(Boolean);
  if (segments.length === 0) return false;
  // Every path segment must be a URL-safe slug (no spaces / punctuation / encodings).
  for (const segment of segments) {
    if (!VALID_SLUG_RE.test(segment)) return false;
  }
  const last = segments[segments.length - 1];
  if (segments[0] === 'platform-guides' && AUTO_GUIDE_SLUG_RE.test(last)) return false;
  if (segments[0] === 'blog' && EXCLUDED_ARTICLE_SLUGS.has(last)) return false;
  // P1-01: exclude fragile random-hash learning-path URLs emitted by early sitemap versions
  // (e.g. /learning-paths/r9722mc7k7cn7n3hnq2f37fdqn80y6yv). Convex doc IDs are 32-char
  // lowercase alphanumeric; they regenerate and orphan the old URL into a 404.
  if (segments[0] === 'learning-paths' && /^[a-z0-9]{32}$/.test(last)) return false;
  return true;
}

function generateSitemap(routes) {
  const currentDate = new Date().toISOString().split('T')[0];
  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
`;
  routes.forEach((route) => {
    xml += `  <url>
    <loc>${SITE_URL}${route.path}</loc>
    <lastmod>${route.lastmod || currentDate}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>
`;
  });
  xml += `</urlset>`;
  return xml;
}

/**
 * Case-study detail routes parsed from the TS fallback config (authoritative
 * public URLs). These pages are indexable long-form content and must be in the
 * sitemap so crawlers discover them (GSC "Not found (404)" fix).
 */
function caseStudyRoutes() {
  const file = path.join(__dirname, '../src/config/caseStudies/caseStudiesFallback.ts');
  if (!fs.existsSync(file)) return [];
  const text = fs.readFileSync(file, 'utf8');
  const routes = [];
  const seen = new Set();
  for (const m of text.matchAll(/\{\s*slug:\s*"([^"]+)"/g)) {
    const slug = m[1];
    if (!VALID_SLUG_RE.test(slug) || seen.has(slug)) continue;
    seen.add(slug);
    routes.push({
      path: `/learning/case-studies/${slug}`,
      priority: '0.7',
      changefreq: 'monthly',
    });
  }
  return routes;
}

/**
 * Fetch dynamic routes from Convex HTTP API (/api/sitemap-data)
 */
async function fetchDynamicRoutes() {
  let baseUrl = process.env.CONVEX_SITE_URL;
  if (!baseUrl && process.env.VITE_CONVEX_URL) {
    baseUrl = process.env.VITE_CONVEX_URL.replace('.convex.cloud', '.convex.site');
  }
  if (!baseUrl) {
    console.warn('⚠️  Convex URL not found. Skipping dynamic routes.');
    console.warn('   Set CONVEX_SITE_URL or VITE_CONVEX_URL in .env.local');
    return [];
  }
  const url = baseUrl.replace(/\/$/, '') + '/api/sitemap-data';
  const dynamicRoutes = [];
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.articles && data.articles.length) {
      data.articles.forEach((a) => {
        dynamicRoutes.push({
          path: a.path.replace(SITE_URL, ''),
          priority: '0.8',
          changefreq: 'weekly',
          lastmod: a.lastmod,
        });
      });
      console.log(`   ✅ Fetched ${data.articles.length} blog articles`);
    }
    if (data.guides && data.guides.length) {
      data.guides.forEach((g) => {
        dynamicRoutes.push({
          path: g.path.replace(SITE_URL, ''),
          priority: '0.7',
          changefreq: 'monthly',
          lastmod: g.lastmod,
        });
      });
      console.log(`   ✅ Fetched ${data.guides.length} platform guides`);
    }
    if (data.paths && data.paths.length) {
      data.paths.forEach((p) => {
        dynamicRoutes.push({
          path: p.path.replace(SITE_URL, ''),
          priority: '0.7',
          changefreq: 'monthly',
          lastmod: p.lastmod,
        });
      });
      console.log(`   ✅ Fetched ${data.paths.length} learning paths`);
    }
  } catch (err) {
    console.warn('   ⚠️  Could not fetch Convex sitemap data:', err.message);
  }
  return dynamicRoutes;
}

async function main() {
  try {
    console.log('🚀 Generating sitemap...');
    const dynamic = await fetchDynamicRoutes();
    const caseStudies = caseStudyRoutes();
    if (caseStudies.length) {
      console.log(`   ✅ Parsed ${caseStudies.length} case-study detail routes`);
    }
    // Keep only canonical, indexable, self-canonicalizing routes.
    const before = [...staticRoutes, ...dynamic, ...caseStudies];
    const seen = new Set();
    const allRoutes = before.filter((r) => {
      const path = typeof r.path === 'string' && r.path.startsWith('/') ? r.path : `/${r.path || ''}`;
      if (SITEMAP_EXCLUDED.has(path)) return false;
      if (!isSitemapEligibleRoute(path)) return false;
      const url = SITE_URL + path;
      if (seen.has(url)) return false;
      seen.add(url);
      return true;
    });
    const removed = before.length - allRoutes.length;
    if (removed > 0) {
      console.log(`   ⚠️  Filtered ${removed} non-canonical / duplicate / malformed URL(s) from the sitemap.`);
    }
    // P0-03 verification guard: hard-fail if the sitemap ever leaks a www host or duplicate URL.
    // Search engines treat www. + non-www as two competing duplicate URLs, which is the root
    // cause of this audit's indexing collapse. No <loc> may ever contain 'www.' or repeat.
    const leakedWww = allRoutes.filter((r) => (SITE_URL + r.path).includes('www.'));
    if (leakedWww.length > 0) {
      throw new Error(`Sitemap would emit ${leakedWww.length} www-host URL(s): ${leakedWww.map((r) => SITE_URL + r.path).join(', ')}`);
    }
    const urlSet = new Set(allRoutes.map((r) => SITE_URL + r.path));
    if (urlSet.size !== allRoutes.length) {
      throw new Error(`Sitemap contains ${allRoutes.length - urlSet.size} duplicate URL(s) after filtering`);
    }
    const xml = generateSitemap(allRoutes);
    fs.writeFileSync(SITEMAP_PATH, xml, 'utf8');
    console.log(`✅ Sitemap generated successfully!`);
    console.log(`   Location: ${SITEMAP_PATH}`);
    console.log(`   Total URLs: ${allRoutes.length}`);
    console.log(`   Static: ${staticRoutes.length}, Dynamic: ${dynamic.length}`);

    // Notify IndexNow that the sitemap has been updated
    const INDEXNOW_KEY = "contentanonymity-indexnow-2026-secure-random-key-abc123def456";
    try {
      const indexnowRes = await fetch("https://api.indexnow.org/indexnow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: `${SITE_URL}/sitemap.xml`, key: INDEXNOW_KEY }),
      });
      if (indexnowRes.ok) {
        console.log(`   ✅ IndexNow notified of sitemap update`);
      } else {
        console.warn(`   ⚠️  IndexNow notification returned ${indexnowRes.status}`);
      }
    } catch (err) {
      console.warn(`   ⚠️  IndexNow notification failed: ${err.message}`);
    }
  } catch (error) {
    console.error('❌ Error generating sitemap:', error);
    process.exit(1);
  }
}

// Run if executed directly
main();

export { generateSitemap, fetchDynamicRoutes };
