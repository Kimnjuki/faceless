import { mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";

const mergeFieldValidator = v.object({
  nicheName: v.optional(v.string()),
  nicheRationale: v.optional(v.string()),
  recommendedPlatform: v.optional(v.string()),
  contentIdea1: v.optional(v.string()),
  topMatches: v.optional(v.array(v.string())),
});

/**
 * Submit a lead (email capture) into email_subscribers.
 * When source is niche-quiz-report, also enrolls the welcome ESP sequence and fires ESP_WEBHOOK_URL if set.
 */
export const create = mutation({
  args: {
    email: v.string(),
    source: v.optional(v.string()),
    fields: v.optional(mergeFieldValidator),
  },
  handler: async (ctx, { email, source, fields }) => {
    const normalized = email.trim().toLowerCase();
    if (!normalized.includes("@")) {
      throw new Error("Valid email required");
    }
    const now = Date.now();
    const leadSource = source ?? "website";
    const existing = await ctx.db
      .query("email_subscribers")
      .withIndex("by_email", (q) => q.eq("email", normalized))
      .first();

    const welcome =
      leadSource === "niche-quiz-report"
        ? {
            sequence: "Faceless Quiz Welcome",
            source: leadSource,
            enrolledAt: now,
            status: "active",
            nicheName: fields?.nicheName,
            nicheRationale: fields?.nicheRationale,
            recommendedPlatform: fields?.recommendedPlatform,
            contentIdea1: fields?.contentIdea1,
            topMatches: fields?.topMatches,
          }
        : undefined;

    let id;
    if (existing) {
      const prev =
        existing.customFields && typeof existing.customFields === "object"
          ? (existing.customFields as Record<string, unknown>)
          : {};
      await ctx.db.patch(existing._id, {
        source: leadSource,
        status: "active",
        lastEngaged: now,
        customFields: welcome ? { ...prev, welcome } : prev,
      });
      id = existing._id;
    } else {
      id = await ctx.db.insert("email_subscribers", {
        email: normalized,
        source: leadSource,
        status: "active",
        subscribedAt: now,
        lastEngaged: now,
        customFields: welcome ? { welcome } : undefined,
      });
    }

    if (leadSource === "niche-quiz-report") {
      await ctx.scheduler.runAfter(0, internal.welcomeSequence.notifyEspWebhook, {
        email: normalized,
        event: "welcome_sequence_enroll",
        fields: fields ?? {},
        subscriberId: String(id),
      });
    }

    return id;
  },
});

export const list = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit }) => {
    let results = await ctx.db.query("email_subscribers").collect();
    results.sort((a, b) => b.subscribedAt - a.subscribedAt);
    if (limit) results = results.slice(0, limit);
    return results;
  },
});
