import { Link } from "react-router-dom";
import { ArrowRight, Lock, Rocket, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { trackButtonClick } from "@/utils/analytics";

const paths = [
  {
    id: "beginner",
    icon: Rocket,
    audience: "Beginner",
    entry: "Start with the Niche Finder Quiz",
    next: "Get a personalised starter plan and first content ideas",
    href: "/tools/niche-quiz",
    cta: "Find my faceless niche",
  },
  {
    id: "posting",
    icon: TrendingUp,
    audience: "Already posting",
    entry: "Use platform guides and the profitability calculator",
    next: "Tighten growth and monetisation without relying on your face",
    href: "/platform-guides",
    cta: "Open platform guides",
    secondaryHref: "/tools/calculator",
    secondaryCta: "Estimate earnings",
  },
  {
    id: "privacy",
    icon: Lock,
    audience: "Privacy-focused",
    entry: "Read How to Create Content Anonymously",
    next: "Follow the Anonymity Ladder, checklist, and payout caution notes",
    href: "/how-to-create-content-anonymously",
    cta: "Anonymous creation guide",
    secondaryHref: "/guides/anonymous-payouts-for-creators",
    secondaryCta: "Anonymous payouts",
  },
];

export default function HomepageAudiencePaths() {
  return (
    <section aria-labelledby="audience-paths-heading" className="py-14 md:py-16">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto text-center mb-10">
          <h2 id="audience-paths-heading" className="text-3xl md:text-4xl font-bold mb-3">
            Choose your starting path
          </h2>
          <p className="text-muted-foreground text-lg">
            One clear next step for beginners, active creators, and privacy-first builders—no hype, no identity required to start.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-5 max-w-6xl mx-auto">
          {paths.map((path) => {
            const Icon = path.icon;
            return (
              <div key={path.id} className="rounded-2xl border bg-card/60 p-6 flex flex-col">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 mb-4">
                  <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                </div>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary mb-2">
                  {path.audience}
                </p>
                <h3 className="text-lg font-semibold mb-2">{path.entry}</h3>
                <p className="text-sm text-muted-foreground mb-5 flex-1">{path.next}</p>
                <div className="flex flex-col gap-2">
                  <Button asChild onClick={() => trackButtonClick(`path_${path.id}`, "homepage")}>
                    <Link to={path.href}>
                      {path.cta} <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  {path.secondaryHref && path.secondaryCta && (
                    <Button asChild variant="outline" size="sm">
                      <Link to={path.secondaryHref}>{path.secondaryCta}</Link>
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
