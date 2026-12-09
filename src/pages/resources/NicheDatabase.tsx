import { useState } from "react";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, TrendingUp, TrendingDown, Minus, Star, DollarSign, Loader2, RefreshCw } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { useNiches } from "@/hooks/useNiches";
import { NICHE_DATABASE_INTRO_MARKDOWN } from "@/config/niches/fallbackIntro";
import { nichePublicPath } from "@/lib/nicheSlug";

const TrendIcon = ({ status }: { status: string }) => {
  switch (status) {
    case "rising":
      return <TrendingUp className="h-4 w-4 text-green-500" />;
    case "declining":
      return <TrendingDown className="h-4 w-4 text-red-500" />;
    default:
      return <Minus className="h-4 w-4 text-gray-500" />;
  }
};

export default function NicheDatabase() {
  const hasConvex = Boolean(import.meta.env.VITE_CONVEX_URL);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"profitability" | "difficulty">("profitability");

  const { niches, loading, error, refetch, totalCount, usingFallback } = useNiches({
    category: categoryFilter,
    difficulty: difficultyFilter,
    searchQuery: searchQuery,
    sortBy: sortBy
  });

  return (
    <>
      <SEO
        title="100+ Faceless Content Niches (2026): Difficulty & Income Guide"
        description="Browse 130+ faceless niches by platform, effort and monetisation. Compare, shortlist and start with a plan that fits your skills."
        url="https://contentanonymity.com/resources/niches"
        canonical="https://contentanonymity.com/resources/niches"
        type="website"
        faqData={[
          {
            question: "How should I read profitability and difficulty scores?",
            answer:
              "Profitability is a composite heuristic (demand, monetization mix, competition). Difficulty reflects production effort. Neither is a promise of earnings.",
          },
          {
            question: "Do you include RPM or policy risk?",
            answer:
              "Earnings ranges are context only. Always verify current platform monetization and AI-disclosure rules before scaling a niche.",
          },
          {
            question: "How do I shortlist niches faster?",
            answer:
              "Use Best by goal above, filter by difficulty/category, or take the Niche Finder Quiz, then open detail pages to compare stacks.",
          },
        ]}
        breadcrumbItems={[
          { name: 'Home', url: 'https://contentanonymity.com' },
          { name: 'Resources', url: 'https://contentanonymity.com/resources/templates' },
          { name: 'Niche Database', url: 'https://contentanonymity.com/resources/niches' }
        ]}
      />
      <Header />
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-12">
          <div className="max-w-7xl mx-auto">
            {/* Header */}
            <div className="mb-8">
              <div className="flex items-center gap-4 mb-4">
                <h1 className="text-4xl font-bold">Profitable Niche Database</h1>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => refetch()}
                  disabled={loading}
                  title="Refresh niches"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                </Button>
              </div>
              <p className="text-lg text-muted-foreground max-w-3xl">
                Explore <strong>{totalCount}+</strong> researched faceless niches with profitability scores, difficulty, competition, RPM hints, and monetization paths—built for AI voiceover, stock footage, screen capture, and text-first formats.
                {usingFallback && (
                  <span className="block mt-2 text-sm">
                    Showing the full on-site database{hasConvex ? " (Convex list empty—using bundled data)" : ""}.
                  </span>
                )}
              </p>
              <p className="mt-3 text-sm">
                New here? Read the{" "}
                <Link to="/resources/100-faceless-content-niches" className="text-primary underline">
                  100+ Faceless Niches decision guide
                </Link>{" "}
                or{" "}
                <Link to="/tools/niche-quiz" className="text-primary underline">
                  take the Niche Finder Quiz
                </Link>
                .
              </p>
            </div>

            <article className="mb-12 rounded-2xl border border-primary/10 bg-card/60 backdrop-blur-sm p-6 md:p-10 prose prose-lg dark:prose-invert max-w-none prose-headings:text-foreground prose-p:text-foreground/90 prose-strong:text-foreground">
              <ReactMarkdown>{NICHE_DATABASE_INTRO_MARKDOWN}</ReactMarkdown>
            </article>

            <section className="mb-12" aria-labelledby="best-by-goal-heading">
              <h2 id="best-by-goal-heading" className="text-2xl font-bold mb-3">
                Best faceless niches by goal
              </h2>
              <p className="text-muted-foreground mb-6 max-w-3xl">
                Shortlist by outcome first, then open detail pages for difficulty, competition, earnings context, and AI stacks. Scores are heuristics—not income guarantees.
              </p>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    title: "Fastest to first upload",
                    body: "Easy difficulty, screen or stock-friendly formats, clear scripts.",
                    filterHint: "Filter difficulty → Easy",
                  },
                  {
                    title: "Highest monetization upside",
                    body: "Sort by profitability; prefer niches with ads + affiliates + digital products.",
                    filterHint: "Sort → Profitability",
                  },
                  {
                    title: "Lower policy / brand risk",
                    body: "Avoid medical claims and gray-hat “get rich” angles; favor educational explainers.",
                    filterHint: "Read each niche’s risk notes",
                  },
                  {
                    title: "Short-form first",
                    body: "Productivity, AI tools, and tip-style niches that loop well on TikTok/Reels/Shorts.",
                    filterHint: "Search “productivity” or “AI”",
                  },
                  {
                    title: "Search / evergreen traffic",
                    body: "Finance education, how-tos, and Pinterest-friendly DIY with durable keywords.",
                    filterHint: "Category → Finance or Education",
                  },
                  {
                    title: "Still deciding?",
                    body: "Take the Niche Finder Quiz, then return here to compare your match against peers.",
                    filterHint: "Open /tools/niche-quiz",
                    href: "/tools/niche-quiz",
                  },
                ].map((item) => (
                  <div key={item.title} className="rounded-xl border bg-card p-5">
                    <h3 className="font-semibold mb-2">{item.title}</h3>
                    <p className="text-sm text-muted-foreground mb-3">{item.body}</p>
                    {item.href ? (
                      <Button variant="outline" size="sm" asChild>
                        <Link to={item.href}>{item.filterHint}</Link>
                      </Button>
                    ) : (
                      <p className="text-xs text-primary font-medium">{item.filterHint}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section className="mb-12" aria-labelledby="niche-hub-faq-heading">
              <h2 id="niche-hub-faq-heading" className="text-2xl font-bold mb-4">
                Niche database FAQ
              </h2>
              <div className="space-y-4 max-w-3xl">
                {[
                  {
                    q: "How should I read profitability and difficulty scores?",
                    a: "Profitability is a composite heuristic (demand + monetization mix + competition pressure). Difficulty reflects production effort and learning curve. Neither is a promise of earnings.",
                  },
                  {
                    q: "Do you include RPM or policy risk?",
                    a: "Where we have earnings ranges we show them as context. Always cross-check current platform monetization and AI-disclosure rules before scaling a niche.",
                  },
                  {
                    q: "How many niches are in this database?",
                    a: `This hub lists ${totalCount}+ faceless niches you can filter and open as detail pages. Pair it with the Niche Finder Quiz for a faster shortlist.`,
                  },
                ].map((faq) => (
                  <div key={faq.q} className="rounded-lg border p-4">
                    <h3 className="font-medium mb-2">{faq.q}</h3>
                    <p className="text-sm text-muted-foreground">{faq.a}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Filters */}
            <div className="mb-8 space-y-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="niche-search"
                    name="search"
                    placeholder="Search niches..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="w-full md:w-[180px]">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="Finance & Wealth">Finance & Wealth</SelectItem>
                    <SelectItem value="Health & Wellness">Health & Wellness</SelectItem>
                    <SelectItem value="Tech & Productivity">Tech & Productivity</SelectItem>
                    <SelectItem value="Lifestyle & Entertainment">Lifestyle & Entertainment</SelectItem>
                    <SelectItem value="Business & Marketing">Business & Marketing</SelectItem>
                    <SelectItem value="Evergreen Education">Evergreen Education</SelectItem>
                    <SelectItem value="Niche Hobbies">Niche Hobbies</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
                  <SelectTrigger className="w-full md:w-[180px]">
                    <SelectValue placeholder="Difficulty" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Levels</SelectItem>
                    <SelectItem value="easy">Easy</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="hard">Hard</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={sortBy} onValueChange={(value) => setSortBy(value as "profitability" | "difficulty")}>
                  <SelectTrigger className="w-full md:w-[180px]">
                    <SelectValue placeholder="Sort By" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="profitability">Profitability</SelectItem>
                    <SelectItem value="difficulty">Difficulty</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Loading State */}
            {loading && (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            )}

            {/* Error State */}
            {error && !loading && (
              <div className="text-center py-12">
                <p className="text-destructive mb-4">{error}</p>
                <p className="text-sm text-muted-foreground">
                  If you use Convex, verify deployment and niche seed data—or browse the bundled database below.
                </p>
              </div>
            )}

            {/* Niches Grid */}
            {!loading && !error && (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {niches.length > 0 ? (
                  niches.map((niche) => (
                <Card key={niche.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between mb-2">
                          <Badge variant="secondary">
                            {typeof niche.category === 'string' 
                              ? niche.category 
                              : niche.category?.name || 'Uncategorized'}
                          </Badge>
                      <div className="flex items-center gap-1">
                        <TrendIcon status={niche.trend_status ?? 'stable'} />
                        <span className="text-xs text-muted-foreground capitalize">{niche.trend_status ?? 'stable'}</span>
                      </div>
                    </div>
                    <CardTitle className="text-xl">{niche.niche_name}</CardTitle>
                    <CardDescription>{niche.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Star className="h-4 w-4 text-yellow-500" />
                          <span className="font-semibold">Profitability: {niche.profitability_score}/10</span>
                        </div>
                        <Badge variant="outline" className="capitalize">{niche.difficulty_level}</Badge>
                      </div>
                      
                      <div className="space-y-2 text-sm">
                        {niche.estimated_earnings_range && (
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">Potential Revenue:</span>
                            <span className="font-medium">{niche.estimated_earnings_range}</span>
                          </div>
                        )}
                        {niche.startup_cost && (
                          <div>
                            <span className="text-muted-foreground">Startup Cost: </span>
                            <span className="font-medium">{niche.startup_cost}</span>
                          </div>
                        )}
                        <div>
                          <span className="text-muted-foreground">Competition: </span>
                          <span className="font-medium capitalize">{niche.competition_level}</span>
                        </div>
                      </div>

                                  {niche.best_ai_tools && niche.best_ai_tools.length > 0 && (
                                    <div>
                                      <p className="text-xs text-muted-foreground mb-2">Best AI Tools:</p>
                                      <div className="flex flex-wrap gap-1">
                                        {niche.best_ai_tools.map((tool: string, idx: number) => (
                                          <Badge key={idx} variant="outline" className="text-xs">
                                            {tool}
                                          </Badge>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                      <Button className="w-full" size="sm" asChild>
                        <Link to={nichePublicPath(niche)}>
                          View Details
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
                  ))
                ) : (
                  <div className="col-span-full text-center py-12">
                    <p className="text-muted-foreground">No niches match your filters.</p>
                    <p className="text-sm text-muted-foreground mt-2">
                      Clear search or set category and difficulty to “All” to see the full list.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}

