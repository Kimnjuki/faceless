import { internalAction, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import {
  reengagementPack,
  renderPackBody,
  SITE_BASE,
  WELCOME_SEQUENCE_NAME,
  WELCOME_SEQUENCE_SOURCE,
  welcomePackEmails,
} from "./welcomeSequencePack";

const mergeFieldValidator = v.object({
  nicheName: v.optional(v.string()),
  nicheRationale: v.optional(v.string()),
  recommendedPlatform: v.optional(v.string()),
  contentIdea1: v.optional(v.string()),
  topMatches: v.optional(v.array(v.string())),
});

/** Upsert the welcome sequence + campaigns into Convex (operator / deploy seed). */
export const seed = mutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const existing = await ctx.db.query("email_sequences").collect();
    let sequence = existing.find((s) => s.name === WELCOME_SEQUENCE_NAME);
    if (sequence) {
      await ctx.db.patch(sequence._id, {
        type: "welcome",
        triggerEvent: WELCOME_SEQUENCE_SOURCE,
        active: true,
      });
    } else {
      const id = await ctx.db.insert("email_sequences", {
        name: WELCOME_SEQUENCE_NAME,
        type: "welcome",
        triggerEvent: WELCOME_SEQUENCE_SOURCE,
        waitTime: 0,
        active: true,
        createdAt: now,
      });
      sequence = await ctx.db.get(id);
    }
    if (!sequence) throw new Error("Failed to create welcome sequence");

    const campaigns = await ctx.db
      .query("email_campaigns")
      .withIndex("by_sequence", (q) => q.eq("sequenceId", sequence!._id))
      .collect();

    for (const email of welcomePackEmails) {
      const content = [
        ...email.body,
        "",
        `CTA: ${email.ctaLabel} → ${SITE_BASE}${email.ctaPath}`,
        `Preview: ${email.previewText}`,
      ].join("\n\n");
      const match = campaigns.find((c) => c.sortOrder === email.id);
      if (match) {
        await ctx.db.patch(match._id, {
          subject: email.subject,
          content,
          conditions: { delayDays: email.delayDays, step: email.id },
        });
      } else {
        await ctx.db.insert("email_campaigns", {
          sequenceId: sequence._id,
          subject: email.subject,
          content,
          sortOrder: email.id,
          conditions: { delayDays: email.delayDays, step: email.id },
          createdAt: now,
        });
      }
    }

    const reengageName = `${WELCOME_SEQUENCE_NAME} · Re-engagement`;
    let reengage = existing.find((s) => s.name === reengageName);
    if (!reengage) {
      const rid = await ctx.db.insert("email_sequences", {
        name: reengageName,
        type: "re_engagement",
        triggerEvent: "quiz-incomplete",
        waitTime: reengagementPack.delayDays,
        active: true,
        createdAt: now,
      });
      reengage = await ctx.db.get(rid);
    }
    if (reengage) {
      const reCampaigns = await ctx.db
        .query("email_campaigns")
        .withIndex("by_sequence", (q) => q.eq("sequenceId", reengage!._id))
        .collect();
      const content = [
        ...reengagementPack.body,
        "",
        `CTA: ${reengagementPack.ctaLabel} → ${SITE_BASE}${reengagementPack.ctaPath}`,
      ].join("\n\n");
      if (reCampaigns[0]) {
        await ctx.db.patch(reCampaigns[0]._id, {
          subject: reengagementPack.subject,
          content,
          conditions: { delayDays: reengagementPack.delayDays },
        });
      } else {
        await ctx.db.insert("email_campaigns", {
          sequenceId: reengage._id,
          subject: reengagementPack.subject,
          content,
          sortOrder: 1,
          conditions: { delayDays: reengagementPack.delayDays },
          createdAt: now,
        });
      }
    }

    return {
      sequenceId: sequence._id,
      emails: welcomePackEmails.length,
      trigger: WELCOME_SEQUENCE_SOURCE,
    };
  },
});

export const getWelcomePack = query({
  args: {},
  handler: async (ctx) => {
    const sequences = await ctx.db.query("email_sequences").collect();
    const sequence = sequences.find((s) => s.name === WELCOME_SEQUENCE_NAME);
    if (!sequence) {
      return { seeded: false as const, emails: welcomePackEmails };
    }
    const campaigns = await ctx.db
      .query("email_campaigns")
      .withIndex("by_sequence", (q) => q.eq("sequenceId", sequence._id))
      .collect();
    campaigns.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    return {
      seeded: true as const,
      sequenceId: sequence._id,
      triggerEvent: sequence.triggerEvent,
      active: sequence.active,
      campaigns: campaigns.map((c) => ({
        id: c._id,
        subject: c.subject,
        sortOrder: c.sortOrder,
        conditions: c.conditions,
      })),
      emails: welcomePackEmails,
    };
  },
});

/**
 * Enroll a quiz lead into the welcome sequence (stores merge fields + notifies ESP webhook if configured).
 */
export const enrollQuizLead = mutation({
  args: {
    email: v.string(),
    fields: v.optional(mergeFieldValidator),
  },
  handler: async (ctx, { email, fields }) => {
    const normalized = email.trim().toLowerCase();
    if (!normalized.includes("@")) throw new Error("Valid email required");
    const now = Date.now();
    const existing = await ctx.db
      .query("email_subscribers")
      .withIndex("by_email", (q) => q.eq("email", normalized))
      .first();

    const welcome = {
      sequence: WELCOME_SEQUENCE_NAME,
      source: WELCOME_SEQUENCE_SOURCE,
      enrolledAt: now,
      status: "active",
      nicheName: fields?.nicheName,
      nicheRationale: fields?.nicheRationale,
      recommendedPlatform: fields?.recommendedPlatform,
      contentIdea1: fields?.contentIdea1,
      topMatches: fields?.topMatches,
    };

    let subscriberId;
    if (existing) {
      const prev =
        existing.customFields && typeof existing.customFields === "object"
          ? (existing.customFields as Record<string, unknown>)
          : {};
      await ctx.db.patch(existing._id, {
        source: WELCOME_SEQUENCE_SOURCE,
        status: "active",
        lastEngaged: now,
        customFields: { ...prev, welcome },
      });
      subscriberId = existing._id;
    } else {
      subscriberId = await ctx.db.insert("email_subscribers", {
        email: normalized,
        source: WELCOME_SEQUENCE_SOURCE,
        status: "active",
        subscribedAt: now,
        lastEngaged: now,
        customFields: { welcome },
      });
    }

    await ctx.scheduler.runAfter(0, internal.welcomeSequence.notifyEspWebhook, {
      email: normalized,
      event: "welcome_sequence_enroll",
      fields: fields ?? {},
      subscriberId: String(subscriberId),
    });

    return { subscriberId, enrolled: true };
  },
});

/** Optional Zapier/Make/ESP webhook. Set ESP_WEBHOOK_URL in Convex dashboard env. */
export const notifyEspWebhook = internalAction({
  args: {
    email: v.string(),
    event: v.string(),
    subscriberId: v.string(),
    fields: mergeFieldValidator,
  },
  handler: async (_ctx, args) => {
    const url = process.env.ESP_WEBHOOK_URL;
    if (!url) {
      return { skipped: true, reason: "ESP_WEBHOOK_URL not set" };
    }

    const firstEmail = welcomePackEmails[0];
    const personalizedBody = renderPackBody(firstEmail.body, args.fields);

    const payload = {
      event: args.event,
      source: WELCOME_SEQUENCE_SOURCE,
      sequence: WELCOME_SEQUENCE_NAME,
      email: args.email,
      subscriberId: args.subscriberId,
      mergeFields: {
        niche_name: args.fields.nicheName ?? null,
        niche_rationale: args.fields.nicheRationale ?? null,
        recommended_platform: args.fields.recommendedPlatform ?? null,
        content_idea_1: args.fields.contentIdea1 ?? null,
        top_matches: args.fields.topMatches ?? [],
      },
      immediateEmail: {
        subject: firstEmail.subject,
        previewText: firstEmail.previewText,
        bodyText: personalizedBody,
        ctaUrl: `${SITE_BASE}${firstEmail.ctaPath}`,
        ctaLabel: firstEmail.ctaLabel,
      },
      sequenceSteps: welcomePackEmails.map((e) => ({
        step: e.id,
        delayDays: e.delayDays,
        subject: e.subject,
        ctaPath: e.ctaPath,
      })),
      sentAt: new Date().toISOString(),
    };

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.ESP_WEBHOOK_SECRET
          ? { Authorization: `Bearer ${process.env.ESP_WEBHOOK_SECRET}` }
          : {}),
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`ESP webhook failed (${res.status}): ${text.slice(0, 200)}`);
    }
    return { ok: true, status: res.status };
  },
});
