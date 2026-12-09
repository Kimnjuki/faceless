import { Link } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SITE_URL } from "@/lib/site-url";

const CANONICAL = `${SITE_URL}/guides/faceless-ai-policy-watch`;
const REVIEWED = "2026-12-09";

const updates = [
  {
    date: "2026-12-09",
    title: "Hub launch — how we track faceless & AI policy risk",
    body: "This living page summarizes how ContentAnonymity approaches YouTube, TikTok, and Meta guidance for AI-assisted and faceless creators. Always click through to primary sources before monetizing.",
  },
];

const sources = [
  {
    platform: "YouTube",
    links: [
      {
        label: "YouTube Partner Program",
        href: "https://support.google.com/youtube/answer/72851",
      },
      {
        label: "Community Guidelines",
        href: "https://www.youtube.com/howyoutubeworks/policies/community-guidelines/",
      },
    ],
    notes:
      "Watch for reused content, inauthentic / mass-produced patterns, and disclosure expectations when AI is material to the video.",
  },
  {
    platform: "TikTok",
    links: [{ label: "TikTok Creators", href: "https://www.tiktok.com/creators" }],
    notes: "Watch labelling, spammy automation, and community guideline updates that affect AI media.",
  },
  {
    platform: "Instagram / Meta",
    links: [{ label: "Instagram Creators", href: "https://creators.instagram.com/" }],
    notes: "Watch AI labelling and authenticity rules for Reels and feed content.",
  },
];

const faqData = [
  {
    question: "Does AI content get monetized?",
    answer:
      "Sometimes—platforms care about originality, viewer value, and policy compliance more than “AI vs not AI” alone. Low-effort mass uploads are the usual risk.",
  },
  {
    question: "Is this legal advice?",
    answer:
      "No. It is educational tracking of publicly documented creator policies. Re-read primary sources and get counsel when needed.",
  },
];

export default function FacelessAiPolicyWatch() {
  return (
    <>
      <SEO
        title="Faceless & AI Policy Watch (Living Hub, 2026)"
        description="Living hub for faceless and AI-assisted creator policy risks on YouTube, TikTok, and Meta—with dated updates and primary-source links."
        url={CANONICAL}
        canonical={CANONICAL}
        type="article"
        author="ContentAnonymity Editorial Team"
        publishedTime={`${REVIEWED}T00:00:00.000Z`}
        modifiedTime={`${REVIEWED}T00:00:00.000Z`}
        faqData={faqData}
        breadcrumbItems={[
          { name: "Home", url: `${SITE_URL}/` },
          { name: "Trust & Safety", url: `${SITE_URL}/trust-and-safety` },
          { name: "Faceless & AI Policy Watch", url: CANONICAL },
        ]}
      />
      <Header />
      <main className="min-h-screen">
        <section className="py-16 bg-gradient-to-br from-primary/5 via-background to-background">
          <div className="container mx-auto px-4 max-w-3xl">
            <Badge className="mb-4" variant="secondary">
              Living policy hub
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
              Faceless &amp; AI Policy Watch
            </h1>
            <p className="text-lg text-muted-foreground mb-4">
              Dated notes and primary-source links for creators using faceless formats and AI assistance—without promising
              that automation alone leads to monetization.
            </p>
            <p className="text-sm text-muted-foreground mb-6">
              ContentAnonymity Editorial Team · Last verified {REVIEWED} · Not legal advice
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/trust-and-safety">Trust &amp; Safety</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/how-to-create-content-anonymously">Anonymity pillar</Link>
              </Button>
            </div>
          </div>
        </section>

        <article className="container mx-auto px-4 max-w-3xl py-12 prose prose-slate dark:prose-invert">
          <h2>How to use this hub</h2>
          <p>
            Skim the latest update, open the official links for your platform, then apply the practical checklist below before
            you scale volume. We update when material policy changes land—or at least monthly.
          </p>

          <h2>Latest updates</h2>
          <div className="not-prose space-y-4 my-6">
            {updates.map((u) => (
              <div key={u.date + u.title} className="rounded-xl border p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary mb-1">{u.date}</p>
                <h3 className="font-semibold mb-2">{u.title}</h3>
                <p className="text-sm text-muted-foreground">{u.body}</p>
              </div>
            ))}
          </div>

          <h2>Primary sources by platform</h2>
          {sources.map((s) => (
            <section key={s.platform}>
              <h3>{s.platform}</h3>
              <ul>
                {s.links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} rel="noopener noreferrer" target="_blank">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
              <p>{s.notes}</p>
            </section>
          ))}

          <h2>Practical checklist before you scale AI-assisted faceless content</h2>
          <ul>
            <li>Does each upload solve a specific viewer problem?</li>
            <li>Did a human edit for accuracy, originality, and clarity?</li>
            <li>Are affiliate and AI disclosures present where required?</li>
            <li>Are you avoiding mass identical templates with no new value?</li>
            <li>Have you re-read monetization rules in the last 90 days?</li>
          </ul>

          <div className="not-prose flex flex-wrap gap-3 my-8">
            <Button asChild>
              <Link to="/blog/youtube-monetization-ai-faceless-policy-2026">
                YouTube AI &amp; faceless monetization guide
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/learning/email-welcome-sequence">Welcome email sequence (ESP pack)</Link>
            </Button>
          </div>

          <h2>FAQ</h2>
          <div className="not-prose">
            <Accordion type="single" collapsible className="w-full">
              {faqData.map((faq, i) => (
                <AccordionItem key={faq.question} value={`w-${i}`}>
                  <AccordionTrigger className="text-left">{faq.question}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">{faq.answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
