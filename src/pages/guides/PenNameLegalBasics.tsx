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

const CANONICAL = `${SITE_URL}/guides/pen-name-legal-basics-for-creators`;
const REVIEWED = "2026-12-09";

const faqData = [
  {
    question: "Is a pen name the same as full anonymity?",
    answer:
      "No. A pen name is a public brand identity. Payment processors, platforms, and tax authorities may still require your legal name privately.",
  },
  {
    question: "Do I need to register a trademark to use a pen name?",
    answer:
      "Not always. Many creators start without registration. Trademark can help protect a brand later—get jurisdiction-specific advice if you invest heavily in the name.",
  },
  {
    question: "Can I sign contracts under a pen name?",
    answer:
      "Public-facing work can use the brand; legal contracts usually need the legal entity or person behind it. Keep a clear mapping in your records.",
  },
];

export default function PenNameLegalBasics() {
  return (
    <>
      <SEO
        title="Pen Name Basics for Faceless Creators"
        description="How faceless creators use pen names: public brand vs legal identity, contracts, domains, and what a pen name does not protect."
        url={CANONICAL}
        canonical={CANONICAL}
        type="article"
        author="ContentAnonymity Editorial Team"
        publishedTime={`${REVIEWED}T00:00:00.000Z`}
        modifiedTime={`${REVIEWED}T00:00:00.000Z`}
        faqData={faqData}
        breadcrumbItems={[
          { name: "Home", url: `${SITE_URL}/` },
          { name: "Create Anonymously", url: `${SITE_URL}/how-to-create-content-anonymously` },
          { name: "Pen Name Basics", url: CANONICAL },
        ]}
      />
      <Header />
      <main className="min-h-screen">
        <section className="py-16 bg-gradient-to-br from-primary/5 via-background to-background">
          <div className="container mx-auto px-4 max-w-3xl">
            <Badge className="mb-4" variant="secondary">
              Anonymity spoke
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
              Pen Name Legal Basics for Creators
            </h1>
            <p className="text-lg text-muted-foreground mb-4">
              A practical, non-lawyer overview of pen names for faceless creators: brand identity, private legal identity,
              and common pitfalls.
            </p>
            <p className="text-sm text-muted-foreground mb-6">
              ContentAnonymity Editorial Team · Last verified {REVIEWED} · Not legal advice
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/how-to-create-content-anonymously">Anonymity pillar</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/guides/anonymous-payouts-for-creators">Anonymous payouts</Link>
              </Button>
            </div>
          </div>
        </section>

        <article className="container mx-auto px-4 max-w-3xl py-12 prose prose-slate dark:prose-invert">
          <h2>What a pen name is for</h2>
          <p>
            A pen name (or brand name) is the identity your audience sees. It can reduce casual doxxing and keep personal
            search results cleaner. It does <strong>not</strong> replace KYC, tax filings, or platform identity checks.
          </p>

          <h2>Public brand vs private legal identity</h2>
          <ul>
            <li>Public: channel name, social handles, site byline, email display name.</li>
            <li>Private: government ID for ads/payouts, bank accounts, invoices, contracts.</li>
            <li>Keep a private map of brand → legal entity in encrypted notes—not in public bios.</li>
          </ul>

          <h2>Practical checklist</h2>
          <ol>
            <li>Pick a distinctive brand that is not your legal name or workplace nickname.</li>
            <li>Secure matching handles/domain before announcing.</li>
            <li>Use a dedicated creator email under the brand.</li>
            <li>Route contracts and payouts through the correct legal person/entity.</li>
            <li>Read <Link to="/guides/doxxing-prevention-for-creators">doxxing prevention</Link> before going public.</li>
          </ol>

          <h2>What this guide is not</h2>
          <p>
            This is educational content, not jurisdiction-specific legal advice. Rules for DBAs, trademarks, and taxation
            vary. When money or liability is significant, talk to a qualified professional where you live.
          </p>

          <div className="not-prose flex flex-wrap gap-3 my-8">
            <Button asChild>
              <Link to="/privacy/threat-models">Threat models</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/guides/anonymous-payouts-for-creators">Payouts &amp; KYC</Link>
            </Button>
          </div>

          <h2>FAQ</h2>
          <div className="not-prose">
            <Accordion type="single" collapsible className="w-full">
              {faqData.map((faq, i) => (
                <AccordionItem key={faq.question} value={`pn-${i}`}>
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
