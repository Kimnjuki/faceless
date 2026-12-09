import { useState, useEffect, useRef, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "convex/react";
import { Sparkles, ArrowRight, Check, ShieldCheck } from "lucide-react";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import SEO from "../../components/SEO";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { trackToolUsage } from "@/utils/analytics";
import { useTrackEvent } from "@/hooks/useTrackEvent";
import { api } from "../../../convex/_generated/api";

const quizFaqData = [
  {
    question: "How accurate is the niche finder quiz?",
    answer:
      "It ranks fit signals from your answers—skills, time, format, and monetization goals. Treat the match as a shortlist, then validate with the niche database and a small content test.",
  },
  {
    question: "Do I need an account to take the quiz?",
    answer:
      "No. Complete it anonymously in about two minutes. You can explore matching niches and tools without signing up.",
  },
  {
    question: "Can I change answers or retake later?",
    answer:
      "Yes. Retake anytime as your constraints change. The quiz is a planning helper, not a permanent lock-in.",
  },
  {
    question: "What happens after I get a niche match?",
    answer:
      "Open related niche pages, run the profitability calculator, and follow Getting Started for a first-30-days publishing plan.",
  },
];

const howItWorks = [
  {
    step: "1",
    title: "Answer 7 short questions",
    body: "Anonymity comfort, time, formats, monetization goals, and risk tolerance—no personal identity required.",
  },
  {
    step: "2",
    title: "Get a fit-scored niche match",
    body: "We score demand, competition context, and monetization timing against your answers.",
  },
  {
    step: "3",
    title: "Validate and start",
    body: "Cross-check the niche database, sketch a 30-day plan, then publish a small test batch.",
  },
];

const relatedNiches = [
  { href: "/resources/niches", label: "Full niche database (100+)" },
  { href: "/niches/personal-finance-tips-faceless", label: "Personal finance tips" },
  { href: "/getting-started", label: "Getting started guide" },
  { href: "/tools/calculator", label: "Profitability calculator" },
  { href: "/how-to-create-content-anonymously", label: "Create content anonymously" },
  { href: "/learning/case-studies", label: "Faceless case studies" },
];

type QuestionType = "single_select" | "multi_select" | "rank_priorities" | "multi_select_with_search";

type QuizQuestion = {
  id: string;
  question: string;
  type: QuestionType;
  options: string[];
  weightDimension: string;
};

const questions: QuizQuestion[] = [
  {
    id: "anonymity_comfort",
    question: "Your anonymity comfort level",
    type: "single_select",
    options: ["Fully anonymous", "Pseudonym OK", "Voice only OK", "Open to evolving"],
    weightDimension: "anonymity_sensitivity"
  },
  {
    id: "time_commitment",
    question: "Time you can commit per week",
    type: "single_select",
    options: ["Under 5 hrs", "5–10 hrs", "10–20 hrs", "20+ hrs"],
    weightDimension: "time_available"
  },
  {
    id: "content_format",
    question: "Preferred content format",
    type: "multi_select",
    options: ["AI voiceover video", "Text + AI images", "Carousel / slides", "Podcast (voice only)", "Shorts / Reels"],
    weightDimension: "content_format_preference"
  },
  {
    id: "monetization_goal",
    question: "Primary monetization goal",
    type: "single_select",
    options: ["Ad revenue", "Affiliate commissions", "Digital products / courses", "Sponsorships", "SaaS / tools"],
    weightDimension: "monetization_priority"
  },
  {
    id: "risk_tolerance",
    question: "Risk tolerance",
    type: "single_select",
    options: ["Low", "Medium", "High"],
    weightDimension: "risk_tolerance"
  },
  {
    id: "startup_budget",
    question: "Startup budget",
    type: "single_select",
    options: ["$0", "$1–$50/mo", "$50–$200/mo", "$200+/mo"],
    weightDimension: "startup_cost_tolerance"
  },
  {
    id: "niche_affinity",
    question: "Interests & skills",
    type: "single_select",
    options: ["Finance & investing", "Health & wellness", "Tech & AI", "Business & entrepreneurship", "Education & explainers", "Gaming", "True crime", "Self-improvement", "Travel (faceless)", "History & documentaries"],
    weightDimension: "niche_affinity"
  }
];

const nicheProfiles = [
  { niche: "Finance & Investing", score: 91, competition: "High", revenueContext: "Variable — depends on audience & monetization", demand: "500K–2M", monetizationTimeline: "2–4 months" },
  { niche: "Tech & AI", score: 87, competition: "Medium", revenueContext: "Variable — depends on audience & monetization", demand: "300K–1.5M", monetizationTimeline: "2–5 months" },
  { niche: "Business & Entrepreneurship", score: 83, competition: "Medium", revenueContext: "Variable — depends on audience & monetization", demand: "200K–1M", monetizationTimeline: "3–5 months" },
  { niche: "Education & Explainers", score: 79, competition: "Low", revenueContext: "Variable — depends on audience & monetization", demand: "150K–800K", monetizationTimeline: "3–6 months" }
];

export default function NicheQuiz() {
  const [currentQuestion, setCurrentQuestion] = useState(0);

  useEffect(() => {
    trackToolUsage('Niche Quiz', 'tools');
  }, []);
  const [answers, setAnswers] = useState<string[]>([]);
  const [showResults, setShowResults] = useState(false);
  const track = useTrackEvent();
  const startedRef = useRef(false);

  const handleAnswer = (answer: string) => {
    const newAnswers = [...answers, answer];
    setAnswers(newAnswers);
    if (!startedRef.current) {
      startedRef.current = true;
      track("quiz_started", { questionCount: questions.length });
    }

    if (currentQuestion < questions.length - 1) {
      setTimeout(() => setCurrentQuestion(currentQuestion + 1), 300);
    } else {
      track("quiz_completed", { answers: newAnswers.length });
      setTimeout(() => setShowResults(true), 300);
    }
  };

  const recommendation = useMemo(() => {
    const affinity = answers[6];
    const monetization = answers[3];
    if (affinity === "Finance & investing") return nicheProfiles[0];
    if (affinity === "Tech & AI") return nicheProfiles[1];
    if (affinity === "Business & entrepreneurship") return nicheProfiles[2];
    if (affinity === "Education & explainers") return nicheProfiles[3];
    if (monetization === "Ad revenue (CPM)") return nicheProfiles[0];
    if (monetization === "SaaS / tools") return nicheProfiles[1];
    if (monetization === "Digital products / courses") return nicheProfiles[3];
    if (monetization === "Sponsorships") return nicheProfiles[2];
    return nicheProfiles[0];
  }, [answers]);

  const navigate = useNavigate();

  const hasConvex = Boolean(import.meta.env.VITE_CONVEX_URL);
  const allPaths = useQuery(
    api.learningPaths.list,
    hasConvex ? { limit: 10 } : "skip"
  );
  const allTools = useQuery(
    api.tools.list,
    hasConvex ? {} : "skip"
  );

  const starterKitViewedRef = useRef(false);

  useEffect(() => {
    if (showResults && !starterKitViewedRef.current) {
      starterKitViewedRef.current = true;
      track("starter_kit_viewed", { niche: recommendation.niche });
    }
  }, [showResults, recommendation.niche, track]);

  const handleViewPlaybook = () => {
    sessionStorage.setItem(
      "quiz_result",
      JSON.stringify({
        niche: recommendation.niche,
        score: recommendation.score,
        competition: recommendation.competition,
        revenueContext: recommendation.revenueContext,
        demand: recommendation.demand,
        monetizationTimeline: recommendation.monetizationTimeline,
      })
    );
    navigate("/dashboard/playbook");
  };

  const nicheToToolCategories: Record<string, string[]> = {
    "Finance & Investing": ["AI Scripting/Writing", "Design & Thumbnails", "AI Video Generation"],
    "Tech & AI": ["AI Scripting/Writing", "AI Video Generation", "Generative Video (AI)"],
    "Business & Entrepreneurship": ["AI Scripting/Writing", "Repurposing/Automation", "Design & Thumbnails"],
    "Education & Explainers": ["AI Voiceover", "AI Video Creation", "AI Scripting/Writing"],
  };

  const recommendedPath = useMemo(() => {
    if (!allPaths || allPaths.length === 0) return null;
    return allPaths[0];
  }, [allPaths]);

  const recommendedTools = useMemo(() => {
      if (!allTools || allTools.length === 0) return [];
      const categories = nicheToToolCategories[recommendation.niche] || ["AI Scripting/Writing", "Video Editing"];
      return allTools
        .filter(t => categories.includes(t.categoryId as unknown as string))
        .slice(0, 3);
    }, [allTools, recommendation.niche]);

  const hasStarterKit = recommendedPath || recommendedTools.length > 0;

  return (
    <>
      <SEO
        title="Niche Finder Quiz: Find Your Faceless Niche (Free, 2 Min)"
        description="Answer 7 questions and get a faceless niche match with difficulty, earning context, and a first-30-days plan. Free—no signup needed."
        url="https://contentanonymity.com/tools/niche-quiz"
        canonical="https://contentanonymity.com/tools/niche-quiz"
        faqData={quizFaqData}
        breadcrumbItems={[
          { name: 'Tools', url: 'https://contentanonymity.com/tools/all' },
          { name: 'Niche Finder Quiz', url: 'https://contentanonymity.com/tools/niche-quiz' }
        ]}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          "name": "Niche Finder Quiz",
          "url": "https://contentanonymity.com/tools/niche-quiz",
          "applicationCategory": "BusinessApplication",
          "operatingSystem": "Web",
          "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
          },
          "description": "Answer short questions to surface faceless niches matched to your skills, time, and monetization goals."
        }}
      />
      <Header />
      <main className="py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            {!showResults ? (
              <>
                <div className="text-center mb-8">
                  <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-primary/10 mb-4">
                    <Sparkles className="h-6 w-6 text-primary" />
                  </div>
                  <h1 className="text-3xl font-bold mb-2">Niche Finder Quiz: Find Your Faceless Niche</h1>
                  <p className="text-muted-foreground">Answer 7 questions to get a faceless niche match—free, about 2 minutes, no signup.</p>
                  <div className="mt-3 inline-flex items-center gap-2 text-xs text-muted-foreground border rounded-full px-3 py-1">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    We never store personally identifiable answers — only anonymous preference patterns
                  </div>
                </div>

                <div className="mb-8 grid gap-3 sm:grid-cols-3">
                  {howItWorks.map((item) => (
                    <div key={item.step} className="rounded-xl border bg-muted/30 p-4 text-left">
                      <p className="text-xs font-semibold uppercase tracking-wide text-primary mb-1">
                        Step {item.step}
                      </p>
                      <p className="font-medium text-sm mb-1">{item.title}</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">{item.body}</p>
                    </div>
                  ))}
                </div>

                <Card className="mb-8 border-dashed">
                  <CardContent className="pt-6">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Sample result</p>
                    <h2 className="text-lg font-semibold mb-2">Example match: Personal finance education</h2>
                    <div className="flex flex-wrap gap-2 mb-3">
                      <Badge variant="secondary">Competition: Medium</Badge>
                      <Badge variant="outline">Fit score example: 82/100</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">
                      Illustrative only—your quiz scores demand, monetization timeline, and format fit. Then open the niche database to compare RPM bands and policy risk before you publish.
                    </p>
                    <Button variant="outline" size="sm" asChild>
                      <Link to="/resources/niches">Browse similar niches</Link>
                    </Button>
                  </CardContent>
                </Card>

                <div className="mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">Question {currentQuestion + 1} of {questions.length}</span>
                    <span className="text-sm font-medium">{Math.round(((currentQuestion + 1) / questions.length) * 100)}%</span>
                  </div>
                  <Progress value={((currentQuestion + 1) / questions.length) * 100} />
                </div>

                <Card>
                  <CardContent className="pt-8 pb-6">
                   <h2 className="text-xl font-bold mb-2">{questions[currentQuestion].question}</h2>
                   <p className="text-xs text-muted-foreground mb-6">Dimension: {questions[currentQuestion].weightDimension}</p>
                    <div className="space-y-3">
                      {questions[currentQuestion].options.map((option, index) => (
                        <Button
                          key={index}
                          variant="outline"
                          className="w-full justify-start text-left h-auto py-4 hover:border-primary hover:bg-primary/5"
                          onClick={() => handleAnswer(option)}
                        >
                          {option}
                        </Button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : (
              <div className="space-y-6">
                <div className="text-center">
                  <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 mb-4">
                    <Check className="h-8 w-8 text-primary" />
                  </div>
                  <h1 className="text-3xl font-bold mb-2">Your Top Niche Match</h1>
                  <p className="text-muted-foreground">Based on your answers, here's our recommendation</p>
                </div>

                <Card className="border-2 border-primary">
                  <CardContent className="pt-6">
                    <div className="text-center mb-6">
                      <h2 className="text-2xl font-bold mb-2">{recommendation.niche}</h2>
                      <div className="flex items-center justify-center gap-3">
                        <Badge>Competition: {recommendation.competition}</Badge>
                        <Badge variant="secondary">Fit Score: {recommendation.score}/100</Badge>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-3 mb-6 text-sm">
                      <div className="p-3 rounded-lg bg-muted/50"><span className="font-medium">Monthly Search Demand:</span> {recommendation.demand}</div>
                      <div className="p-3 rounded-lg bg-muted/50"><span className="font-medium">Monetization Context:</span> {recommendation.revenueContext}</div>
                      <div className="p-3 rounded-lg bg-muted/50"><span className="font-medium">Monetization Timeline:</span> {recommendation.monetizationTimeline}</div>
                      <div className="p-3 rounded-lg bg-muted/50"><span className="font-medium">Production Difficulty:</span> Medium</div>
                    </div>

                    <div className="space-y-4 mb-6">
                      <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                        <Check className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold mb-1">High Demand</p>
                          <p className="text-sm text-muted-foreground">Growing audience interest</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                        <Check className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold mb-1">Multiple Revenue Streams</p>
                          <p className="text-sm text-muted-foreground">Ads, affiliates, and products</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                        <Check className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold mb-1">Faceless Friendly</p>
                          <p className="text-sm text-muted-foreground">Perfect for anonymous creators</p>
                        </div>
                      </div>
                     </div>

                     {hasStarterKit && (
                       <div className="mb-6 p-4 rounded-xl border bg-muted/30">
                         <h3 className="text-lg font-semibold mb-3">Your Starter Kit</h3>
                         {recommendedPath && (
                           <div className="mb-3">
                             <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Learning Path</p>
                             <p className="font-medium">{recommendedPath.name}</p>
                             <p className="text-xs text-muted-foreground">
                               {recommendedPath.modules?.length ?? 0} modules · {recommendedPath.difficultyLevel ?? "intermediate"}
                             </p>
                           </div>
                         )}
                         {recommendedTools.length > 0 && (
                           <div>
                             <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Recommended Tools</p>
                             <div className="flex flex-wrap gap-2">
                               {recommendedTools.map(tool => (
                                 <Badge key={tool._id} variant="outline">{tool.name}</Badge>
                               ))}
                             </div>
                           </div>
                         )}
                       </div>
                     )}

                     <Button className="w-full" size="lg" onClick={handleViewPlaybook}>
                       View Your AI Playbook <ArrowRight className="ml-2 h-4 w-4" />
                     </Button>
                  </CardContent>
                </Card>

                <Button variant="outline" className="w-full" onClick={() => {
                  setCurrentQuestion(0);
                  setAnswers([]);
                  setShowResults(false);
                }}>
                  Retake Quiz
                </Button>
              </div>
            )}
          </div>

          <div className="max-w-4xl mx-auto mt-16 space-y-12">
            <section>
              <h2 className="text-2xl font-bold mb-4">Related niches &amp; next steps</h2>
              <ul className="grid sm:grid-cols-2 gap-3">
                {relatedNiches.map((item) => (
                  <li key={item.href}>
                    <Link
                      to={item.href}
                      className="block rounded-lg border px-4 py-3 text-sm font-medium hover:border-primary hover:bg-primary/5 transition-colors"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4">Niche Finder Quiz FAQ</h2>
              <Accordion type="single" collapsible className="w-full">
                {quizFaqData.map((faq, i) => (
                  <AccordionItem key={faq.question} value={`faq-${i}`}>
                    <AccordionTrigger className="text-left">{faq.question}</AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">{faq.answer}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </section>

            <div className="prose prose-lg dark:prose-invert max-w-none">
              <section className="mb-12">
                <h2 className="text-3xl font-bold mb-6">How to Find Your Perfect Faceless Content Niche</h2>
                <p className="text-lg leading-relaxed mb-4">
                  Choosing the right niche is the foundation of a successful faceless content business. This free niche finder quiz helps you shortlist niches that align with your constraints, formats, and monetization goals—then you validate with real publishing tests.
                </p>
                <p className="text-lg leading-relaxed mb-4">
                  High-demand niches like finance and technology can earn more but attract more competition. Emerging niches (AI tools, privacy, specialized education) may grow faster with less noise. Balance interest, demand, competition, and platform policy risk before you commit production time.
                </p>
                <p className="text-lg leading-relaxed mb-4">
                  After your match, use the niche database and profitability calculator, then ship a small batch of content. Niche selection matters—but consistent, policy-safe execution decides outcomes.
                </p>
              </section>

              <section className="mb-12">
                <h2 className="text-3xl font-bold mb-6">Top Faceless Content Niches for 2026</h2>
                <p className="text-lg leading-relaxed mb-4">
                  Finance education, AI explainers, productivity systems, and evergreen how-tos remain strong for voiceover and screen-led formats. Lifestyle and self-improvement work when the value is instructional rather than personality-driven.
                </p>
                <p className="text-lg leading-relaxed mb-4">
                  Prefer niches with multiple monetization paths (ads, affiliates, digital products) and formats that never require showing your face. Narrow sub-niches often outperform broad “everything” channels.
                </p>
              </section>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
