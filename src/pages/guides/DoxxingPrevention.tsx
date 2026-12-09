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

const CANONICAL = `${SITE_URL}/guides/doxxing-prevention-for-creators`;
const REVIEWED = "2026-12-09";

const faqData = [
  {
    question: "What is doxxing in a creator context?",
    answer:
      "Publishing or linking personal identifiers (legal name, home, workplace, phone, family) without consent—often via OSINT from posts, WHOIS, or account cross-links.",
  },
  {
    question: "Can I be fully un-doxxable?",
    answer:
      "No. Platforms, banks, and hosts retain identity. The goal is reducing voluntary public signals and separating brand from personal life—not guaranteeing invisibility.",
  },
  {
    question: "What should I do if someone threatens to dox me?",
    answer:
      "Document evidence, use platform reporting tools, tighten privacy settings, and seek local legal/safety help if threats are credible. Do not engage in illegal retaliation.",
  },
];

export default function DoxxingPrevention() {
  return (
    <>
      <SEO
        title="Doxxing Prevention for Faceless Creators"
        description="Reduce doxxing risk as a faceless creator: account hygiene, metadata, location leaks, cross-linking, and a calm incident response outline."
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
          { name: "Doxxing Prevention", url: CANONICAL },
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
              Doxxing Prevention for Creators
            </h1>
            <p className="text-lg text-muted-foreground mb-4">
              Practical steps to reduce public linkability: hygiene, metadata, location, and cross-platform leaks—paired
              with realistic limits.
            </p>
            <p className="text-sm text-muted-foreground mb-6">
              ContentAnonymity Editorial Team · Last verified {REVIEWED} · Not legal or safety advice
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/privacy/threat-models">Threat models</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/how-to-create-content-anonymously">Anonymity pillar</Link>
              </Button>
            </div>
          </div>
        </section>

        <article className="container mx-auto px-4 max-w-3xl py-12 prose prose-slate dark:prose-invert">
          <h2>Highest-yield leak sources</h2>
          <ul>
            <li>Cross-linking personal and brand accounts</li>
            <li>Old usernames reused from forums, gaming, or school</li>
            <li>WHOIS, invoices, and shipping addresses on domains/merch</li>
            <li>B-roll showing street signs, mail, badges, or workplaces</li>
            <li>Metadata in photos/videos (device, GPS, software)</li>
            <li>Live streams and Stories that reveal real-time location</li>
          </ul>

          <h2>Prevention checklist</h2>
          <ol>
            <li>Separate brand email, handles, and device/browser profile.</li>
            <li>Audit old accounts for reused usernames; retire or rename.</li>
            <li>Strip EXIF/GPS before publishing; prefer stock or sanitized B-roll.</li>
            <li>Use <Link to="/guides/pen-name-legal-basics-for-creators">pen-name basics</Link> for public branding.</li>
            <li>Review <Link to="/privacy/threat-models">threat models</Link> for your creator profile.</li>
            <li>Keep family, school, and workplace offline from brand content.</li>
          </ol>

          <h2>If exposure happens</h2>
          <p>
            Capture screenshots/URLs, report through platform tools, rotate exposed credentials, and consider professional
            help for credible threats. Avoid posting personal rebuttals that add new identifiers.
          </p>

          <div className="not-prose flex flex-wrap gap-3 my-8">
            <Button asChild>
              <Link to="/guides/anonymous-youtube-channel-setup">Anonymous YouTube setup</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/guides/anonymous-instagram-setup">Anonymous Instagram setup</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/trust-and-safety">Trust &amp; Safety</Link>
            </Button>
          </div>

          <h2>FAQ</h2>
          <div className="not-prose">
            <Accordion type="single" collapsible className="w-full">
              {faqData.map((faq, i) => (
                <AccordionItem key={faq.question} value={`dx-${i}`}>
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
