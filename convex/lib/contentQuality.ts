/** Shared body-quality gates for published content (thin stubs → archive / hide). */

export const MIN_ARTICLE_WORDS = 400;

/** Explicit placeholder slugs that must never be indexable even if body grows briefly. */
export const EXCLUDED_ARTICLE_SLUGS = new Set([
  "workflows",
  "anonymity",
  "faceless-youtube-channel-guide-2026",
]);

function extractPlainText(value: unknown, depth = 0): string {
  if (value == null || depth > 8) return "";
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return "";
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        return extractPlainText(JSON.parse(trimmed), depth + 1);
      } catch {
        /* plain / markdown / html */
      }
    }
    return trimmed.replace(/<[^>]+>/g, " ");
  }
  if (Array.isArray(value)) {
    return value.map((item) => extractPlainText(item, depth + 1)).join(" ");
  }
  if (typeof value === "object") {
    const preferred = [
      "intro",
      "title",
      "heading",
      "body",
      "content",
      "text",
      "html",
      "paragraph",
      "paragraphs",
      "answer",
      "question",
      "sections",
      "items",
      "blocks",
      "conclusion",
    ];
    let out = "";
    for (const key of preferred) {
      const v = (value as Record<string, unknown>)[key];
      if (v != null) out += ` ${extractPlainText(v, depth + 1)}`;
    }
    if (!out.trim()) {
      for (const v of Object.values(value as Record<string, unknown>)) {
        out += ` ${extractPlainText(v, depth + 1)}`;
      }
    }
    return out;
  }
  return String(value);
}

export function countContentWords(content: unknown, wordCountField?: number | null): number {
  if (typeof wordCountField === "number" && Number.isFinite(wordCountField) && wordCountField > 0) {
    // Trust stored wordCount only when content is also non-trivial (avoids stale high counts on stubs).
    const text = extractPlainText(content).replace(/\s+/g, " ").trim();
    const measured = text ? text.split(/\s+/).length : 0;
    if (measured >= MIN_ARTICLE_WORDS) return Math.max(measured, Math.floor(wordCountField));
    return measured;
  }
  const text = extractPlainText(content).replace(/\s+/g, " ").trim();
  return text ? text.split(/\s+/).length : 0;
}

export function isSubstantialArticle(article: {
  slug?: string | null;
  content?: unknown;
  wordCount?: number | null;
  redirectToSlug?: string | null;
}): boolean {
  const slug = (article.slug ?? "").trim();
  if (!slug || EXCLUDED_ARTICLE_SLUGS.has(slug)) return false;
  if (article.redirectToSlug) return false;
  return countContentWords(article.content, article.wordCount) >= MIN_ARTICLE_WORDS;
}
