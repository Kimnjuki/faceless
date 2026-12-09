import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { SITE_URL } from "@/lib/site-url";

export default function About() {
  const hasConvex = Boolean(import.meta.env.VITE_CONVEX_URL);
  const author = useQuery(api.profiles.getAuthorProfile, hasConvex ? {} : "skip");

  return (
    <>
      <SEO
        title="About ContentAnonymity — Editorial Team & Methodology"
        description="Who runs ContentAnonymity, our research methodology, update and corrections policy, and how we help creators earn anonymously with policy-safe AI workflows."
        url={`${SITE_URL}/about`}
        canonical={`${SITE_URL}/about`}
        breadcrumbItems={[{ name: "About", url: `${SITE_URL}/about` }]}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: "About ContentAnonymity",
          description:
            "Mission, methodology, and editorial standards behind ContentAnonymity — privacy-first faceless content education.",
          url: `${SITE_URL}/about`,
          mainEntity: {
            "@type": "Organization",
            name: "ContentAnonymity",
            url: SITE_URL,
            description:
              "Privacy-first education and tools for anonymous and faceless content creators.",
          },
        }}
      />
      <Header />
      <div className="min-h-screen py-16 md:py-24">
        <div className="container mx-auto px-4 max-w-3xl">
          <Badge className="mb-4">About ContentAnonymity</Badge>
          <h1 className="text-4xl md:text-5xl font-bold mb-6">About ContentAnonymity</h1>
          <p className="text-lg text-muted-foreground mb-10">
            Real people, a clear mission, and tools built for anonymous digital entrepreneurship.
          </p>

          <div className="prose prose-slate dark:prose-invert max-w-none space-y-8">
            <section>
              <h2 className="text-2xl font-semibold">Who runs ContentAnonymity — and why</h2>
              <p>
                ContentAnonymity exists because faceless content is no longer a side curiosity—it is a legitimate path to
                global income. Many of us started as solo operators: building scripts after work, testing AI voice tools on
                weekends, and publishing without ever turning on a camera. That experience shaped this platform: we wanted
                one place where anonymity is a feature, not a limitation—where “faceless” means focus, privacy, and scale—not
                low quality.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Our mission</h2>
              <p>
                We are democratising anonymous income for creators globally. Whether you are in Nairobi, Lagos, London, or
                anywhere with a laptop and bandwidth, you should be able to research niches, plan content, and monetise
                without building a personal brand you do not want. Our mission is to give you education, tools, and data
                so you can compete on ideas and execution—not on showing your face.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Editorial team</h2>
              <p>
                Content is planned and reviewed by the ContentAnonymity Editorial Team—practitioners who have shipped
                faceless YouTube, short-form, and newsletter workflows. When a named specialist is on record, we surface
                their credentials below. Otherwise treat bylines as Editorial Team unless a guide lists a specific reviewer.
              </p>
            </section>

            {hasConvex && author === undefined && (
              <div className="flex items-center gap-2 text-muted-foreground not-prose">
                <Loader2 className="h-5 w-5 animate-spin" /> Loading team profile…
              </div>
            )}

            {author && (
              <Card className="not-prose border-primary/20">
                <CardContent className="pt-6">
                  <h2 className="text-xl font-semibold mb-2">Editorial lead</h2>
                  <p className="font-medium">{author.fullName ?? "ContentAnonymity Editorial"}</p>
                  {author.verifiedExpert && (
                    <Badge variant="secondary" className="mt-2">
                      Verified expert
                    </Badge>
                  )}
                  {author.credentials && author.credentials.length > 0 && (
                    <p className="text-sm text-muted-foreground mt-2">{author.credentials.join(" · ")}</p>
                  )}
                  {author.bio && <p className="text-muted-foreground mt-4 leading-relaxed">{author.bio}</p>}
                  {author.knowsAbout && author.knowsAbout.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-4">
                      {author.knowsAbout.map((k) => (
                        <Badge key={k} variant="outline">
                          {k}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <section>
              <h2 className="text-2xl font-semibold">Research methodology</h2>
              <p>
                Guides combine primary platform documentation (YouTube Partner Program, TikTok Creator policies, Meta AI
                labelling), hands-on tool tests, and composite educational case studies labelled as verified, self-reported,
                or composite. We prefer workflows you can reproduce over unverifiable income screenshots.
              </p>
              <ul>
                <li>Cite or link primary policy sources when compliance is material.</li>
                <li>Separate opinion, tactic, and documented platform rule.</li>
                <li>Flag affiliate relationships and estimated earnings ranges clearly.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Update &amp; corrections policy</h2>
              <p>
                Priority pages are reviewed on a rolling 90-day cycle or sooner when a platform policy changes. If you spot
                an error, use the{" "}
                <Link to="/contact" className="text-primary underline">
                  contact form
                </Link>
                . Material corrections are noted on the page or in a follow-up update when the change affects recommendations.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Income disclaimer</h2>
              <p>
                Examples, calculators, and case studies are educational. Results vary by niche, execution, platform rules,
                and market conditions. Nothing on this site is a guarantee of earnings or legal advice.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">What makes us different</h2>
              <p>
                <strong>Africa-first perspective:</strong> We explicitly design for creators on the continent—payment rails,
                time zones, and real-world constraints—while helping you earn in strong global currencies where it makes sense.
                <br />
                <br />
                <strong>AI-native, policy-aware workflows:</strong> From niche research to script outlines and platform guides,
                our content assumes you will use modern AI responsibly to ship faster—not to spam low-value pages, but to scale
                production you still own and edit.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Trust, privacy &amp; disclosures</h2>
              <p>
                Full policies on editorial independence, AI ethics, copyright, affiliates, and creator privacy live on{" "}
                <Link to="/trust-and-safety" className="text-primary underline">
                  Trust &amp; Safety
                </Link>
                . Data handling is summarized in our{" "}
                <Link to="/privacy-policy" className="text-primary underline">
                  Privacy Policy
                </Link>
                .
              </p>
            </section>

            {!hasConvex && (
              <p className="text-muted-foreground not-prose">
                Connect Convex to surface a live verified author profile from our database.
              </p>
            )}

            <section>
              <h2 className="text-2xl font-semibold">Contact</h2>
              <p>
                Questions, partnerships, press, or corrections? Reach us through the{" "}
                <Link to="/contact" className="text-primary underline">
                  contact form
                </Link>
                . We read every message.
              </p>
            </section>

            <div className="not-prose flex flex-wrap gap-3 pt-4">
              <Button asChild size="lg">
                <Link to="/contact">Get in touch</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/trust-and-safety">Trust &amp; Safety</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
