import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "convex/react";
import { Sparkles, ArrowRight, Check, ShieldCheck } from "lucide-react";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import SEO from "../../components/SEO";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { trackToolUsage } from "@/utils/analytics";
import { useTrackEvent } from "@/hooks/useTrackEvent";
import { api } from "../../../convex/_generated/api";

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
        description="Answer 10 questions and get your top 3 faceless niches with difficulty, earning potential and a first-30-days plan. No signup needed."
        url="https://contentanonymity.com/tools/niche-quiz"
        canonical="https://contentanonymity.com/tools/niche-quiz"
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
                  <p className="text-muted-foreground">Answer a few questions to get your top faceless niche matches—free, about 2 minutes, no signup.</p>
                  <div className="mt-3 inline-flex items-center gap-2 text-xs text-muted-foreground border rounded-full px-3 py-1">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    We never store personally identifiable answers — only anonymous preference patterns
                  </div>
                </div>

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

          {/* Content Depth Section - 200+ words for SEO */}
          <div className="max-w-4xl mx-auto mt-16 prose prose-lg dark:prose-invert max-w-none">
            <section className="mb-12">
              <h2 className="text-3xl font-bold mb-6">How to Find Your Perfect Faceless Content Niche</h2>
              <p className="text-lg leading-relaxed mb-4">
                Choosing the right niche is the foundation of a successful faceless content business. Our free niche finder quiz helps you identify profitable niches that align with your interests, goals, and market demand. The quiz analyzes four key factors: your primary motivation, content creation preferences, target audience, and revenue goals.
              </p>
              <p className="text-lg leading-relaxed mb-4">
                Popular faceless content niches include finance and investing, technology and AI, lifestyle and self-improvement, business and entrepreneurship, and health & fitness. Each niche has different characteristics: competition levels, profit potential, audience size, and content creation requirements. Understanding these factors helps you make an informed decision about which niche to pursue.
              </p>
              <p className="text-lg leading-relaxed mb-4">
                High-demand niches like finance and technology offer substantial earning potential but face more competition. Emerging niches like AI tools and privacy-focused content have lower competition but require more education to build an audience. The key is finding a balance between your interests, market demand, and competition level.
              </p>
              <p className="text-lg leading-relaxed mb-4">
                Our niche finder quiz considers multiple factors to provide personalized recommendations. It evaluates your motivation (quick money vs. long-term business), content preferences (educational vs. entertainment), target audience size, and profit expectations. Based on your answers, we recommend niches that match your profile and offer the best potential for success.
              </p>
              <p className="text-lg leading-relaxed mb-4">
                Once you've identified your niche, the next steps involve validating market demand, researching successful creators in that space, and developing a unique angle. Use our profitability calculator to estimate potential earnings, then start creating content consistently. Remember, niche selection is important, but consistent execution and value delivery are what ultimately determine success in faceless content creation.
              </p>
            </section>

            <section className="mb-12">
              <h2 className="text-3xl font-bold mb-6">Top Faceless Content Niches for 2025</h2>
              <p className="text-lg leading-relaxed mb-4">
                The faceless content landscape continues to evolve, with new niches emerging and existing ones becoming more competitive. Finance and investing remain highly profitable, with creators earning substantial revenue through ad revenue, affiliate marketing, and digital products. Technology and AI content is experiencing explosive growth as interest in artificial intelligence reaches new heights.
              </p>
              <p className="text-lg leading-relaxed mb-4">
                Lifestyle and self-improvement niches offer broad appeal and multiple monetization opportunities. These niches work well for faceless creators because they focus on value and information rather than personal branding. Business and entrepreneurship content attracts high-intent audiences willing to invest in courses, tools, and coaching services.
              </p>
              <p className="text-lg leading-relaxed mb-4">
                Health & fitness remains a strong performer, especially when focusing on specific sub-niches like nutrition, mental health, or workout routines. The key to success in any niche is finding your unique angle and consistently delivering value that helps your audience solve problems or achieve goals.
              </p>
            </section>

            <section className="mb-12">
              <h2 className="text-3xl font-bold mb-6">Why Niche Selection Matters for Faceless Creators</h2>
              <p className="text-lg leading-relaxed mb-4">
                Niche selection is critical for faceless content creators because it determines your audience, competition level, and revenue potential. A well-chosen niche allows you to build authority, attract targeted audiences, and develop multiple revenue streams. Poor niche selection can lead to low engagement, difficulty monetizing, and burnout from creating content that doesn't resonate.
              </p>
              <p className="text-lg leading-relaxed mb-4">
                The best niches for faceless creators have several characteristics: high search demand, engaged audiences, multiple monetization options, and content formats that work well without showing your face. Educational content, tutorials, reviews, and storytelling all work excellently for faceless channels across different niches.
              </p>
              <p className="text-lg leading-relaxed mb-4">
                Use our free niche finder quiz to discover niches that match your goals and interests. Then validate your choice by researching successful creators, analyzing search volume for related keywords, and testing content ideas before fully committing. Remember, you can always pivot or expand into related niches as your channel grows and you learn more about your audience's preferences.
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
