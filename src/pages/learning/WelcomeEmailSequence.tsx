import { Link } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SITE_URL } from "@/lib/site-url";
import {
  quizIncompleteReengagement,
  welcomeEmailSequence,
  WELCOME_SEQUENCE_SOURCE,
} from "@/config/welcomeEmailSequence";

const CANONICAL = `${SITE_URL}/learning/email-welcome-sequence`;

export default function WelcomeEmailSequence() {
  return (
    <>
      <SEO
        title="Faceless Creator Welcome Email Sequence (ESP Pack)"
        description="Copy-ready 5-email welcome sequence after the Niche Finder Quiz—plus a Day-14 re-engagement draft. Privacy-first, no income hype."
        url={CANONICAL}
        canonical={CANONICAL}
        type="article"
        noindex
        breadcrumbItems={[
          { name: "Home", url: `${SITE_URL}/` },
          { name: "Welcome Email Sequence", url: CANONICAL },
        ]}
      />
      <Header />
      <main className="min-h-screen py-12">
        <div className="container mx-auto px-4 max-w-3xl">
          <Badge className="mb-4" variant="secondary">
            P7 retention pack
          </Badge>
          <h1 className="text-4xl font-bold mb-3">Welcome email sequence</h1>
          <p className="text-muted-foreground mb-4">
            Ready-to-paste ESP copy triggered after quiz report opt-in (source:{" "}
            <code className="text-xs">{WELCOME_SEQUENCE_SOURCE}</code>). Value first—results are shown on-site before email
            capture.
          </p>
          <p className="text-sm text-muted-foreground mb-8">
            This page is for operators implementing the sequence. It is <strong>noindex</strong> so it does not compete with
            public guides.
          </p>

          <div className="flex flex-wrap gap-3 mb-10">
            <Button asChild>
              <Link to="/tools/niche-quiz">Open Niche Quiz</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/how-to-create-content-anonymously">Anonymity pillar</Link>
            </Button>
          </div>

          <div className="space-y-6">
            {welcomeEmailSequence.map((email) => (
              <Card key={email.id}>
                <CardHeader>
                  <div className="flex flex-wrap gap-2 mb-2">
                    <Badge>Email {email.id}</Badge>
                    <Badge variant="outline">{email.sendTiming}</Badge>
                  </div>
                  <CardTitle className="text-xl leading-snug">{email.subject}</CardTitle>
                  <p className="text-sm text-muted-foreground">Preview: {email.previewText}</p>
                  <p className="text-sm">
                    Goal: {email.goal} · CTA →{" "}
                    <Link className="text-primary underline" to={email.ctaPath}>
                      {email.ctaLabel}
                    </Link>
                  </p>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-muted-foreground">
                  {email.body.map((line) => (
                    <p key={line.slice(0, 48)}>{line}</p>
                  ))}
                  <p className="font-medium text-foreground pt-2">Button: {email.ctaLabel}</p>
                </CardContent>
              </Card>
            ))}

            <Card className="border-dashed">
              <CardHeader>
                <Badge variant="outline" className="w-fit mb-2">
                  Re-engagement
                </Badge>
                <CardTitle className="text-xl">{quizIncompleteReengagement.subject}</CardTitle>
                <p className="text-sm text-muted-foreground">
                  {quizIncompleteReengagement.sendTiming} · Preview: {quizIncompleteReengagement.previewText}
                </p>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                {quizIncompleteReengagement.body.map((line) => (
                  <p key={line.slice(0, 48)}>{line}</p>
                ))}
                <Button asChild variant="outline" size="sm">
                  <Link to={quizIncompleteReengagement.ctaPath}>{quizIncompleteReengagement.ctaLabel}</Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          <section className="mt-12 rounded-xl border p-5 text-sm text-muted-foreground space-y-2">
            <p className="font-medium text-foreground">ESP implementation notes</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Trigger on lead source <code>{WELCOME_SEQUENCE_SOURCE}</code> from the quiz email capture.</li>
              <li>Merge tags: niche name, rationale, recommended platform, content idea 1.</li>
              <li>Track opens/clicks; map CTAs to quiz, guides, script template, anonymity pillar, calculator.</li>
              <li>Keep frequency low; easy unsubscribe and preference center.</li>
            </ul>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
