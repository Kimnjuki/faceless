import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import SEO from "../../components/SEO";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { trackToolUsage } from "@/utils/analytics";
import { useTrackEvent } from "@/hooks/useTrackEvent";
import { useLeads } from "@/hooks/useLeads";

type Phase = "landing" | "quiz" | "processing" | "results" | "email" | "confirmation";

type QuestionType = "single" | "multi";

type QuizQuestion = {
  id: string;
  progressLabel: string;
  question: string;
  helper: string;
  type: QuestionType;
  maxSelections?: number;
  options: string[];
  continueLabel?: string;
};

type NicheMatch = {
  name: string;
  score: number;
  label: string;
  why: string;
  platform: string;
  contentStyle: string;
  effort: string;
  monetization: string;
  privacyFit: string;
  policyCaution: string;
  ideas: string[];
  tags: string[];
};

const quizFaqData = [
  {
    question: "Is the quiz really free?",
    answer: "Yes. You can complete the quiz and view your niche matches for free.",
  },
  {
    question: "Do I need to show my face?",
    answer:
      "No. The quiz focuses on faceless-friendly niches and creation styles.",
  },
  {
    question: "Will you tell me exactly how much I will earn?",
    answer:
      "No. We provide planning ranges and context, not income guarantees. Results depend on your content quality, consistency, audience, and monetization approach.",
  },
  {
    question: "Do I need an account?",
    answer:
      "No. See your results without signing up. Email is optional if you want your personalized 30-day plan sent to you.",
  },
];

const howItWorks = [
  {
    step: "1",
    title: "Answer 10 quick questions",
    body: "Interests, time, platform, privacy preference, and content style—no account required.",
  },
  {
    step: "2",
    title: "Get three niche matches",
    body: "Each match includes fit score, effort, monetization context, privacy fit, and policy caution.",
  },
  {
    step: "3",
    title: "Start a 30-day plan",
    body: "Pick one niche to test, publish a small batch, and optionally email yourself the checklist.",
  },
];

const questions: QuizQuestion[] = [
  {
    id: "starting_point",
    progressLabel: "Question 1 of 10",
    question: "Where are you starting from?",
    helper: "There is no wrong answer. We’ll tailor your plan to your current experience.",
    type: "single",
    options: [
      "I’m completely new to content creation",
      "I’ve posted occasionally but haven’t found a niche",
      "I have a niche but need a better content system",
      "I already create content and want to grow or monetize",
    ],
  },
  {
    id: "time_available",
    progressLabel: "Question 2 of 10",
    question: "How much time can you realistically spend each week?",
    helper: "Choose the amount you can maintain for at least 30 days—not your best-case week.",
    type: "single",
    options: ["Under 3 hours", "3-6 hours", "7-12 hours", "More than 12 hours"],
  },
  {
    id: "skills_interests",
    progressLabel: "Question 3 of 10",
    question: "Which areas do you enjoy or know reasonably well?",
    helper: "Choose up to three. Interest matters more than being an expert—your niche should be sustainable.",
    type: "multi",
    maxSelections: 3,
    options: [
      "Personal finance and money",
      "Technology, AI, and software",
      "Business, careers, and productivity",
      "Health, fitness, and wellbeing",
      "Travel, food, and lifestyle",
      "History, facts, and storytelling",
      "Gaming, entertainment, and pop culture",
      "Home, DIY, organization, and design",
      "Parenting, relationships, or everyday life",
      "Education, language, or skill-building",
    ],
  },
  {
    id: "content_style",
    progressLabel: "Question 4 of 10",
    question: "Which type of content would you enjoy making most?",
    helper: "Pick the format you could realistically repeat every week.",
    type: "single",
    options: [
      "Narrated videos with stock footage, screen recordings, or AI visuals",
      "Short-form videos with text, voiceover, and simple visuals",
      "Written guides, lists, and tutorials",
      "Audio-only content, such as a podcast or narrated stories",
      "Carousels, quote posts, and visual explainers",
      "I’m not sure yet—show me options",
    ],
  },
  {
    id: "platform",
    progressLabel: "Question 5 of 10",
    question: "Which platform do you most want to start on?",
    helper: "We’ll prioritize niches and formats that work well there.",
    type: "single",
    options: ["YouTube", "TikTok", "Instagram", "Pinterest", "A blog or newsletter", "I’m open to recommendations"],
  },
  {
    id: "privacy",
    progressLabel: "Question 6 of 10",
    question: "How private do you want your creator presence to be?",
    helper: "Your preference affects the tools, formats, and business setup we recommend.",
    type: "single",
    options: [
      "Fully anonymous: no face, real name, or personal details",
      "Mostly private: I may use a pen name but no face",
      "Comfortable with a pseudonymous brand identity",
      "I’m open to showing parts of my identity later",
    ],
  },
  {
    id: "goal_90d",
    progressLabel: "Question 7 of 10",
    question: "What is your main goal for the next 90 days?",
    helper: "Choose the goal that feels most important right now.",
    type: "single",
    options: [
      "Build an audience from zero",
      "Publish consistently and improve my skills",
      "Earn my first income from content",
      "Grow an existing channel or account",
      "Build an asset I can eventually sell or license",
    ],
  },
  {
    id: "ai_use",
    progressLabel: "Question 8 of 10",
    question: "How do you want to use AI in your workflow?",
    helper:
      "AI can speed up research, drafting, editing, and repurposing—but human judgment and original value still matter.",
    type: "single",
    options: [
      "I want AI to handle most of the production",
      "I want AI for research, outlines, and editing support",
      "I want to create mostly manually, with minimal AI",
      "I’m unsure what is appropriate or allowed",
    ],
  },
  {
    id: "strengths",
    progressLabel: "Question 9 of 10",
    question: "Which tasks feel easiest for you?",
    helper: "Choose up to two. We’ll favor niches that match your natural strengths.",
    type: "multi",
    maxSelections: 2,
    options: [
      "Researching topics and finding useful information",
      "Writing scripts, posts, or newsletters",
      "Editing video, images, or audio",
      "Speaking or recording voiceovers",
      "Designing thumbnails, graphics, or slides",
      "Organizing systems, schedules, and workflows",
      "None yet—I want a beginner-friendly path",
    ],
  },
  {
    id: "niche_fit",
    progressLabel: "Question 10 of 10",
    question: "What kind of niche would suit you best?",
    helper: "This helps us balance opportunity, workload, and long-term sustainability.",
    type: "single",
    continueLabel: "See my niche matches",
    options: [
      "Low-effort ideas I can publish consistently",
      "Higher-effort ideas with stronger monetization potential",
      "Evergreen topics that can compound over time",
      "Trend-led topics with faster feedback",
      "Topics where I can build authority and trust",
      "I want a balanced recommendation",
    ],
  },
];

const nicheCatalog: NicheMatch[] = [
  {
    name: "AI Tools for Small Businesses",
    score: 86,
    label: "Strong match",
    why: "Technology, business, and productivity interests pair well with tutorials, comparisons, and screen-led explainers you can produce without showing your face.",
    platform: "YouTube, blog, newsletter",
    contentStyle: "Tutorials, comparisons, tool walkthroughs",
    effort: "Medium",
    monetization: "Affiliate tools, digital templates, sponsorships",
    privacyFit: "High",
    policyCaution: "Disclose affiliate relationships; avoid unsupported performance claims",
    ideas: [
      "7 AI tools that save small-business owners time each week",
      "I tested three AI writing tools for a real business workflow",
      "The simplest AI workflow for creating a monthly content calendar",
    ],
    tags: ["Technology, AI, and software", "Business, careers, and productivity", "YouTube", "A blog or newsletter"],
  },
  {
    name: "Personal Finance Explainers",
    score: 84,
    label: "Strong match",
    why: "Finance topics compound through searchable how-tos and narrated explainers. Strong privacy fit with voiceover and motion graphics.",
    platform: "YouTube, TikTok",
    contentStyle: "Explainers, checklists, myth-busting shorts",
    effort: "Medium–High",
    monetization: "Ads, affiliates, digital planners",
    privacyFit: "High",
    policyCaution: "Avoid guaranteed returns; cite sources for claims",
    ideas: [
      "A beginner emergency-fund plan in 10 minutes",
      "Debt payoff methods compared without the hype",
      "Monthly budget checklist for first-time savers",
    ],
    tags: ["Personal finance and money", "YouTube", "TikTok", "Evergreen topics that can compound over time"],
  },
  {
    name: "Productivity Systems & Templates",
    score: 81,
    label: "Good match",
    why: "Career and productivity niches work well as short-form tips plus downloadable templates—faceless by default.",
    platform: "TikTok, Instagram, newsletter",
    contentStyle: "Short tips, carousels, template demos",
    effort: "Low–Medium",
    monetization: "Templates, mini-courses, affiliates",
    privacyFit: "High",
    policyCaution: "Be clear about results variability; disclose paid tools",
    ideas: [
      "A 15-minute weekly planning system",
      "Notion vs paper: which planner style fits busy weeks",
      "Three templates I use to stay consistent with content",
    ],
    tags: ["Business, careers, and productivity", "TikTok", "Instagram", "Low-effort ideas I can publish consistently"],
  },
  {
    name: "Evergreen How-To Education",
    score: 78,
    label: "Good match",
    why: "Skill-building and education niches reward consistent publishing and search demand without a personal brand.",
    platform: "YouTube, Pinterest, blog",
    contentStyle: "Step-by-step guides, lists, tutorials",
    effort: "Medium",
    monetization: "Ads, affiliates, digital downloads",
    privacyFit: "High",
    policyCaution: "Keep claims educational; update outdated steps",
    ideas: [
      "Learn one useful skill in 20 minutes",
      "Beginner checklist before you start [skill]",
      "Common mistakes that slow beginners down",
    ],
    tags: ["Education, language, or skill-building", "YouTube", "Pinterest", "A blog or newsletter"],
  },
  {
    name: "Home Organization & DIY Visuals",
    score: 74,
    label: "Worth testing",
    why: "Visual, faceless-friendly niches thrive on Pinterest and Reels with process footage and templates.",
    platform: "Pinterest, Instagram",
    contentStyle: "Before/after process, carousels, checklists",
    effort: "Medium",
    monetization: "Affiliates, printables, digital plans",
    privacyFit: "High",
    policyCaution: "Avoid unsafe DIY advice; credit tools and materials",
    ideas: [
      "A 30-minute closet reset that actually sticks",
      "Cheap organizing swaps that look intentional",
      "Weekend deep-clean checklist for small spaces",
    ],
    tags: ["Home, DIY, organization, and design", "Pinterest", "Instagram", "Carousels, quote posts, and visual explainers"],
  },
  {
    name: "History & Fact Storytelling",
    score: 72,
    label: "Worth testing",
    why: "Narrated storytelling and fact explainers fit audio-first and long-form faceless formats with strong privacy.",
    platform: "YouTube, podcast",
    contentStyle: "Narrated stories, fact explainers, shorts clips",
    effort: "Medium–High",
    monetization: "Ads, memberships, affiliates",
    privacyFit: "Maximum",
    policyCaution: "Cite sources; avoid sensationalized claims",
    ideas: [
      "The overlooked story behind a famous event",
      "Five facts most people get wrong about [topic]",
      "A 60-second history short with a clear takeaway",
    ],
    tags: [
      "History, facts, and storytelling",
      "Audio-only content, such as a podcast or narrated stories",
      "YouTube",
      "Topics where I can build authority and trust",
    ],
  },
];

const loadingMessages = [
  "Matching your interests to faceless-friendly niches",
  "Checking production effort and monetization fit",
  "Preparing your first-30-days action plan",
];

function scoreMatches(answers: Record<string, string | string[]>): NicheMatch[] {
  const flat = Object.values(answers).flatMap((v) => (Array.isArray(v) ? v : [v]));
  const platform = String(answers.platform ?? "");
  const privacy = String(answers.privacy ?? "");
  const nicheFit = String(answers.niche_fit ?? "");

  const ranked = nicheCatalog
    .map((niche) => {
      let score = niche.score;
      for (const tag of niche.tags) {
        if (flat.includes(tag)) score += 4;
      }
      if (platform && niche.platform.toLowerCase().includes(platform.toLowerCase().split(" ")[0])) {
        score += 3;
      }
      if (privacy.startsWith("Fully anonymous") || privacy.startsWith("Mostly private")) {
        if (niche.privacyFit === "High" || niche.privacyFit === "Maximum") score += 3;
      }
      if (nicheFit.includes("Low-effort") && niche.effort.toLowerCase().includes("low")) score += 2;
      if (nicheFit.includes("Higher-effort") && niche.effort.toLowerCase().includes("high")) score += 2;
      if (nicheFit.includes("Evergreen") && niche.name.toLowerCase().includes("evergreen")) score += 2;
      if (nicheFit.includes("authority") && niche.name.toLowerCase().includes("history")) score += 2;
      return { ...niche, score: Math.min(98, score) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((niche, index) => ({
      ...niche,
      label: index === 0 ? "Strong match" : index === 1 ? "Good match" : "Worth testing",
    }));

  return ranked;
}

export default function NicheQuiz() {
  const [phase, setPhase] = useState<Phase>("landing");
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [pendingMulti, setPendingMulti] = useState<string[]>([]);
  const [matches, setMatches] = useState<NicheMatch[]>([]);
  const [loadingMsgIndex, setLoadingMsgIndex] = useState(0);
  const [email, setEmail] = useState("");
  const [emailLoading, setEmailLoading] = useState(false);
  const [savedLocally, setSavedLocally] = useState(false);

  const track = useTrackEvent();
  const { createLead } = useLeads();
  const startedRef = useRef(false);

  useEffect(() => {
    trackToolUsage("Niche Quiz", "tools");
  }, []);

  useEffect(() => {
    if (phase !== "processing") return;
    setLoadingMsgIndex(0);
    const msgTimer = window.setInterval(() => {
      setLoadingMsgIndex((i) => (i + 1) % loadingMessages.length);
    }, 900);
    const doneTimer = window.setTimeout(() => {
      const ranked = scoreMatches(answers);
      setMatches(ranked);
      try {
        sessionStorage.setItem(
          "quiz_result",
          JSON.stringify({
            matches: ranked,
            answers,
            completedAt: new Date().toISOString(),
          }),
        );
      } catch {
        /* ignore */
      }
      track("quiz_complete", { matchCount: ranked.length });
      track("quiz_result_viewed", { topNiche: ranked[0]?.name });
      setPhase("results");
    }, 2800);
    return () => {
      window.clearInterval(msgTimer);
      window.clearTimeout(doneTimer);
    };
  }, [phase, answers, track]);

  const q = questions[currentQuestion];
  const progressPct = ((currentQuestion + 1) / questions.length) * 100;

  const startQuiz = () => {
    if (!startedRef.current) {
      startedRef.current = true;
      track("quiz_start", { questionCount: questions.length });
    }
    setPhase("quiz");
    setCurrentQuestion(0);
    setAnswers({});
    setPendingMulti([]);
  };

  const goBack = () => {
    if (phase === "quiz" && currentQuestion > 0) {
      const prev = questions[currentQuestion - 1];
      setCurrentQuestion((c) => c - 1);
      setPendingMulti(
        prev.type === "multi" && Array.isArray(answers[prev.id])
          ? [...(answers[prev.id] as string[])]
          : [],
      );
      return;
    }
    if (phase === "quiz") setPhase("landing");
    if (phase === "email") setPhase("results");
  };

  const advanceAfterAnswer = (nextAnswers: Record<string, string | string[]>) => {
    track("quiz_step_complete", {
      step: currentQuestion + 1,
      questionId: q.id,
    });
    if (currentQuestion < questions.length - 1) {
      const nextQ = questions[currentQuestion + 1];
      setCurrentQuestion((c) => c + 1);
      setPendingMulti(
        nextQ.type === "multi" && Array.isArray(nextAnswers[nextQ.id])
          ? [...(nextAnswers[nextQ.id] as string[])]
          : [],
      );
    } else {
      setAnswers(nextAnswers);
      setPhase("processing");
    }
  };

  const selectSingle = (option: string) => {
    const next = { ...answers, [q.id]: option };
    setAnswers(next);
    window.setTimeout(() => advanceAfterAnswer(next), 180);
  };

  const toggleMulti = (option: string) => {
    const max = q.maxSelections ?? 3;
    setPendingMulti((prev) => {
      if (prev.includes(option)) return prev.filter((x) => x !== option);
      if (prev.length >= max) return prev;
      return [...prev, option];
    });
  };

  const continueMulti = () => {
    if (pendingMulti.length === 0) {
      toast.error("Select at least one option to continue");
      return;
    }
    const next = { ...answers, [q.id]: pendingMulti };
    setAnswers(next);
    advanceAfterAnswer(next);
  };

  const saveShortlist = () => {
    try {
      localStorage.setItem(
        "niche_shortlist",
        JSON.stringify({ matches, savedAt: new Date().toISOString() }),
      );
      setSavedLocally(true);
      track("niche_shortlisted", { niches: matches.map((m) => m.name) });
      toast.success("Niches saved on this device");
    } catch {
      toast.error("Could not save locally");
    }
  };

  const submitEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setEmailLoading(true);
    try {
      const top = matches[0];
      await createLead(email.trim(), "niche-quiz-report", {
        nicheName: top?.name,
        nicheRationale: top?.why,
        recommendedPlatform: top?.platform,
        contentIdea1: top?.ideas?.[0],
        topMatches: matches.map((m) => m.name),
      });
      track("quiz_report_emailed", {
        emailDomain: email.split("@")[1] ?? "unknown",
        niche: top?.name ?? "unknown",
      });
      track("email_subscribed", { source: "niche-quiz-report" });
      track("welcome_sequence_enrolled", { source: "niche-quiz-report" });
      toast.success("Your plan is on the way");
      setPhase("confirmation");
    } catch {
      /* toast handled in hook */
    } finally {
      setEmailLoading(false);
    }
  };

  const topMatch = matches[0];

  const trustBullets = useMemo(
    () => [
      "Free and no signup required to see your results",
      "Built for faceless and anonymous creators",
      "Includes effort, monetization potential, and policy-risk context",
      "No hype, no guaranteed-income promises",
    ],
    [],
  );

  return (
    <>
      <SEO
        title="Niche Finder Quiz: Find Your Faceless Niche (Free)"
        description="Answer 10 quick questions and get three faceless niche ideas matched to your interests, skills, and privacy preferences—plus a simple first-30-days plan."
        url="https://contentanonymity.com/tools/niche-quiz"
        canonical="https://contentanonymity.com/tools/niche-quiz"
        faqData={quizFaqData}
        breadcrumbItems={[
          { name: "Tools", url: "https://contentanonymity.com/tools/all" },
          { name: "Niche Finder Quiz", url: "https://contentanonymity.com/tools/niche-quiz" },
        ]}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Faceless Niche Finder Quiz",
          url: "https://contentanonymity.com/tools/niche-quiz",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          description:
            "Answer 10 questions to get three faceless niche matches with effort, monetization context, privacy fit, and a first-30-days plan.",
        }}
      />
      <Header />
      <main className="py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            {phase === "landing" && (
              <div className="space-y-8">
                <div className="text-center">
                  <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-primary/10 mb-4">
                    <Sparkles className="h-6 w-6 text-primary" />
                  </div>
                  <h1 className="text-3xl md:text-4xl font-bold mb-3">
                    Find a faceless niche that fits you
                  </h1>
                  <p className="text-muted-foreground text-lg mb-4">
                    Answer 10 quick questions. Get three niche matches, a privacy-friendly starting plan, and the tools
                    you need to create without showing your face.
                  </p>
                  <div className="mt-3 inline-flex items-center gap-2 text-xs text-muted-foreground border rounded-full px-3 py-1">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Takes about 2 minutes. No account required to see results.
                  </div>
                </div>

                <ul className="grid gap-2 text-sm">
                  {trustBullets.map((item) => (
                    <li key={item} className="flex items-start gap-2 rounded-lg border bg-muted/30 px-3 py-2">
                      <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Button size="lg" onClick={startQuiz}>
                    Find my niche <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                  <Button size="lg" variant="outline" asChild>
                    <a href="#how-it-works">See how it works</a>
                  </Button>
                </div>

                <div id="how-it-works" className="grid gap-3 sm:grid-cols-3 scroll-mt-24">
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
              </div>
            )}

            {phase === "quiz" && q && (
              <div className="space-y-6">
                <div className="flex items-center justify-between gap-3">
                  <Button variant="ghost" size="sm" onClick={goBack} className="gap-1 -ml-2">
                    <ArrowLeft className="h-4 w-4" /> Back
                  </Button>
                  <span className="text-sm text-muted-foreground">{q.progressLabel}</span>
                </div>
                <Progress value={progressPct} />
                <Card>
                  <CardContent className="pt-8 pb-6">
                    <h2 className="text-xl font-bold mb-2">{q.question}</h2>
                    <p className="text-sm text-muted-foreground mb-6">{q.helper}</p>
                    <div className="space-y-3">
                      {q.options.map((option) => {
                        const selected = q.type === "multi" && pendingMulti.includes(option);
                        return (
                          <Button
                            key={option}
                            variant={selected ? "default" : "outline"}
                            className="w-full justify-start text-left h-auto py-4 whitespace-normal"
                            onClick={() => (q.type === "single" ? selectSingle(option) : toggleMulti(option))}
                          >
                            {option}
                          </Button>
                        );
                      })}
                    </div>
                    {q.type === "multi" && (
                      <Button className="w-full mt-6" size="lg" onClick={continueMulti}>
                        {q.continueLabel ?? "Continue"}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {phase === "processing" && (
              <div className="text-center py-16 space-y-4">
                <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
                <h2 className="text-2xl font-bold">Matching you with faceless niches</h2>
                <p className="text-muted-foreground">
                  We’re reviewing your interests, time, platform, privacy preference, and content style.
                </p>
                <p className="text-sm font-medium text-primary">{loadingMessages[loadingMsgIndex]}</p>
                <p className="text-xs text-muted-foreground">This usually takes less than 10 seconds.</p>
              </div>
            )}

            {phase === "results" && (
              <div className="space-y-8">
                <div className="text-center">
                  <h1 className="text-3xl font-bold mb-2">Your top 3 faceless niche matches</h1>
                  <p className="text-muted-foreground">
                    Based on your answers, these niches balance your interests, available time, preferred platform, and
                    privacy preferences.
                  </p>
                  <p className="text-xs text-muted-foreground mt-3">
                    These are starting recommendations, not guarantees. Treat them as hypotheses to test with real
                    content and audience feedback.
                  </p>
                </div>

                {matches.map((match) => (
                  <Card key={match.name} className={match.label === "Strong match" ? "border-2 border-primary" : ""}>
                    <CardContent className="pt-6 space-y-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge>{match.label}</Badge>
                        <Badge variant="secondary">{match.score}/100</Badge>
                      </div>
                      <h2 className="text-2xl font-bold">{match.name}</h2>
                      <div>
                        <p className="text-sm font-medium mb-1">Why this fits you</p>
                        <p className="text-sm text-muted-foreground">{match.why}</p>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3 text-sm">
                        <div className="rounded-lg bg-muted/50 p-3">
                          <span className="font-medium">Best platform:</span> {match.platform}
                        </div>
                        <div className="rounded-lg bg-muted/50 p-3">
                          <span className="font-medium">Content style:</span> {match.contentStyle}
                        </div>
                        <div className="rounded-lg bg-muted/50 p-3">
                          <span className="font-medium">Production effort:</span> {match.effort}
                        </div>
                        <div className="rounded-lg bg-muted/50 p-3">
                          <span className="font-medium">Monetization potential:</span> {match.monetization}
                        </div>
                        <div className="rounded-lg bg-muted/50 p-3">
                          <span className="font-medium">Privacy fit:</span> {match.privacyFit}
                        </div>
                        <div className="rounded-lg bg-muted/50 p-3">
                          <span className="font-medium">Policy caution:</span> {match.policyCaution}
                        </div>
                      </div>
                      <div>
                        <p className="text-sm font-medium mb-2">First 3 content ideas</p>
                        <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1">
                          {match.ideas.map((idea) => (
                            <li key={idea}>{idea}</li>
                          ))}
                        </ul>
                      </div>
                      <Button variant="outline" asChild>
                        <Link to="/resources/niches">Compare in Niche Database</Link>
                      </Button>
                    </CardContent>
                  </Card>
                ))}

                <div className="flex flex-col gap-3">
                  <Button size="lg" onClick={() => setPhase("email")}>
                    Email me my personalized plan
                  </Button>
                  <Button size="lg" variant="outline" onClick={saveShortlist}>
                    {savedLocally ? "Saved on this device" : "Save these niches"}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setPhase("landing");
                      setCurrentQuestion(0);
                      setAnswers({});
                      setMatches([]);
                      startedRef.current = false;
                    }}
                  >
                    Retake quiz
                  </Button>
                </div>
              </div>
            )}

            {phase === "email" && (
              <Card>
                <CardContent className="pt-8 pb-6 space-y-4">
                  <Button variant="ghost" size="sm" onClick={goBack} className="gap-1 -ml-2">
                    <ArrowLeft className="h-4 w-4" /> Back to results
                  </Button>
                  <h2 className="text-2xl font-bold">Get your personalized 30-day plan</h2>
                  <p className="text-muted-foreground">
                    We’ll send your three niche matches, recommended content ideas, and a simple first-month checklist.
                  </p>
                  <form onSubmit={submitEmail} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="quiz-email">Email address</Label>
                      <Input
                        id="quiz-email"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                      />
                    </div>
                    <Button type="submit" size="lg" className="w-full" disabled={emailLoading}>
                      {emailLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Email my plan"}
                    </Button>
                  </form>
                  <p className="text-xs text-muted-foreground">
                    No spam. Unsubscribe anytime. We use your email to send your report and occasional practical creator
                    updates. Email is optional—you already saw your results above.
                  </p>
                </CardContent>
              </Card>
            )}

            {phase === "confirmation" && (
              <div className="text-center space-y-6 py-8">
                <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                  <Check className="h-8 w-8 text-primary" />
                </div>
                <h1 className="text-3xl font-bold">Your plan is on the way</h1>
                <p className="text-muted-foreground">
                  Check your inbox for “Your faceless niche matches are ready.” If it hasn’t arrived in a few minutes,
                  check spam or promotions.
                </p>
                <div className="text-left rounded-xl border p-5 space-y-2 max-w-md mx-auto">
                  <p className="font-medium">What happens next</p>
                  <ol className="list-decimal pl-5 text-sm text-muted-foreground space-y-1">
                    <li>Open your niche report.</li>
                    <li>Choose one niche to test for 30 days{topMatch ? ` (start with ${topMatch.name})` : ""}.</li>
                    <li>Create your first piece of content using the recommended format.</li>
                    <li>Review what performs, then double down on what works.</li>
                  </ol>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Button size="lg" asChild>
                    <Link to="/getting-started">Open my first task</Link>
                  </Button>
                  <Button size="lg" variant="outline" asChild>
                    <Link to="/resources/niches">Browse the Niche Database</Link>
                  </Button>
                </div>
              </div>
            )}
          </div>

          {(phase === "landing" || phase === "results") && (
            <div className="max-w-4xl mx-auto mt-16 space-y-10">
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
                <h2>Why a faceless niche quiz beats guessing</h2>
                <p>
                  Choosing a niche is easier when you account for time, privacy preference, platform fit, and sustainable
                  formats—not just what sounds profitable. This free Faceless Niche Finder Quiz turns those inputs into
                  three testable recommendations with effort, monetization context, and policy caution built in.
                </p>
                <p>
                  After your matches, explore the{" "}
                  <Link to="/resources/niches">Faceless Niche Database</Link>, read{" "}
                  <Link to="/how-to-create-content-anonymously">How to Create Content Anonymously</Link>, and use the{" "}
                  <Link to="/tools/calculator">Profitability Calculator</Link> before you scale production.
                </p>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
