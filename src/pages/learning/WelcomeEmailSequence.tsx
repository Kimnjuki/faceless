import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SITE_URL } from "@/lib/site-url";
import {
  buildEspImportPayload,
  quizIncompleteReengagement,
  welcomeEmailSequence,
  WELCOME_MERGE_TAGS,
  WELCOME_SEQUENCE_NAME,
  WELCOME_SEQUENCE_SOURCE,
} from "@/config/welcomeEmailSequence";

const CANONICAL = `${SITE_URL}/learning/email-welcome-sequence`;

export default function WelcomeEmailSequence() {
  const [copied, setCopied] = useState(false);
  const espPayload = useMemo(() => buildEspImportPayload(), []);
  const espJson = useMemo(() => JSON.stringify(espPayload, null, 2), [espPayload]);

  const copyEspJson = async () => {
    try {
      await navigator.clipboard.writeText(espJson);
      setCopied(true);
      toast.success("ESP import JSON copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy — download the JSON instead");
    }
  };

  const downloadEspJson = () => {
    const blob = new Blob([espJson], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "contentanonymity-welcome-esp-pack.json";
    a.click();
    URL.revokeObjectURL(url);
  };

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
            Wired to quiz opt-in (<code className="text-xs">{WELCOME_SEQUENCE_SOURCE}</code>
            ). Convex stores merge fields and posts to <code className="text-xs">ESP_WEBHOOK_URL</code> when set.
            Sequence name: {WELCOME_SEQUENCE_NAME}.
          </p>
          <p className="text-sm text-muted-foreground mb-8">
            This page is for operators implementing the sequence. It is <strong>noindex</strong> so it does not compete with
            public guides.
          </p>

          <div className="flex flex-wrap gap-3 mb-10">
            <Button asChild>
              <Link to="/tools/niche-quiz">Open Niche Quiz</Link>
            </Button>
            <Button type="button" variant="outline" onClick={copyEspJson}>
              {copied ? "Copied JSON" : "Copy ESP JSON"}
            </Button>
            <Button type="button" variant="outline" onClick={downloadEspJson}>
              Download ESP JSON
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
              <li>
                Quiz capture calls <code>leads.create</code> with merge fields and enrolls{" "}
                <code>{WELCOME_SEQUENCE_SOURCE}</code>.
              </li>
              <li>
                Set Convex env <code>ESP_WEBHOOK_URL</code> (optional <code>ESP_WEBHOOK_SECRET</code>) to forward enroll
                events to MailerLite / ConvertKit / Brevo / Zapier / Make.
              </li>
              <li>
                Seed campaigns: <code>npx convex run welcomeSequence:seed</code>
              </li>
              <li>
                Merge tags: {WELCOME_MERGE_TAGS.join(", ")}.
              </li>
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
