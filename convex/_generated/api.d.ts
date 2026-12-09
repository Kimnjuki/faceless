/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as ai from "../ai.js";
import type * as aiTools from "../aiTools.js";
import type * as articleMaintenance from "../articleMaintenance.js";
import type * as articles from "../articles.js";
import type * as challenges from "../challenges.js";
import type * as community from "../community.js";
import type * as content from "../content.js";
import type * as contentCalendar from "../contentCalendar.js";
import type * as contentCategories from "../contentCategories.js";
import type * as contentTools from "../contentTools.js";
import type * as conversions from "../conversions.js";
import type * as courses from "../courses.js";
import type * as crons from "../crons.js";
import type * as dashboard from "../dashboard.js";
import type * as digital_assets from "../digital_assets.js";
import type * as email_subscribers from "../email_subscribers.js";
import type * as health from "../health.js";
import type * as http from "../http.js";
import type * as import_ from "../import.js";
import type * as leads from "../leads.js";
import type * as learningPaths from "../learningPaths.js";
import type * as lib_contentQuality from "../lib/contentQuality.js";
import type * as newsIngestor from "../newsIngestor.js";
import type * as niche_analysis from "../niche_analysis.js";
import type * as niches from "../niches.js";
import type * as personas from "../personas.js";
import type * as platformGuides from "../platformGuides.js";
import type * as playbooks from "../playbooks.js";
import type * as profiles from "../profiles.js";
import type * as redirects from "../redirects.js";
import type * as routeHealth from "../routeHealth.js";
import type * as seedAdsense from "../seedAdsense.js";
import type * as seedFacelessArticle from "../seedFacelessArticle.js";
import type * as seedPlatformGuides from "../seedPlatformGuides.js";
import type * as seedThreatModels from "../seedThreatModels.js";
import type * as supportTickets from "../supportTickets.js";
import type * as templates from "../templates.js";
import type * as threatModels from "../threatModels.js";
import type * as tools from "../tools.js";
import type * as userEvents from "../userEvents.js";
import type * as voiceStudio from "../voiceStudio.js";
import type * as webinars from "../webinars.js";
import type * as welcomeSequence from "../welcomeSequence.js";
import type * as welcomeSequencePack from "../welcomeSequencePack.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  ai: typeof ai;
  aiTools: typeof aiTools;
  articleMaintenance: typeof articleMaintenance;
  articles: typeof articles;
  challenges: typeof challenges;
  community: typeof community;
  content: typeof content;
  contentCalendar: typeof contentCalendar;
  contentCategories: typeof contentCategories;
  contentTools: typeof contentTools;
  conversions: typeof conversions;
  courses: typeof courses;
  crons: typeof crons;
  dashboard: typeof dashboard;
  digital_assets: typeof digital_assets;
  email_subscribers: typeof email_subscribers;
  health: typeof health;
  http: typeof http;
  import: typeof import_;
  leads: typeof leads;
  learningPaths: typeof learningPaths;
  "lib/contentQuality": typeof lib_contentQuality;
  newsIngestor: typeof newsIngestor;
  niche_analysis: typeof niche_analysis;
  niches: typeof niches;
  personas: typeof personas;
  platformGuides: typeof platformGuides;
  playbooks: typeof playbooks;
  profiles: typeof profiles;
  redirects: typeof redirects;
  routeHealth: typeof routeHealth;
  seedAdsense: typeof seedAdsense;
  seedFacelessArticle: typeof seedFacelessArticle;
  seedPlatformGuides: typeof seedPlatformGuides;
  seedThreatModels: typeof seedThreatModels;
  supportTickets: typeof supportTickets;
  templates: typeof templates;
  threatModels: typeof threatModels;
  tools: typeof tools;
  userEvents: typeof userEvents;
  voiceStudio: typeof voiceStudio;
  webinars: typeof webinars;
  welcomeSequence: typeof welcomeSequence;
  welcomeSequencePack: typeof welcomeSequencePack;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
