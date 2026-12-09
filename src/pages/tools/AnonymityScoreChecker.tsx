import { useState, useEffect } from "react";
import { Shield, Check, X, AlertCircle, Globe, Search, Share2, Tag, FileText, BarChart3, Zap, ShieldCheck } from "lucide-react";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import SEO from "../../components/SEO";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { trackToolUsage } from "@/utils/analytics";

type AnonymityScore = {
  overallScore: number;
  privacyLevel: "low" | "medium" | "high" | "maximum";
  scoreBreakdown: {
    identityExposure: number;
    metadataExposure: number;
    behavioralTracking: number;
    platformRisk: number;
  };
  privacyRecommendations: string[];
  securityRecommendations: string[];
  platformSpecific: {
    youtube: { score: number; issues: string[] };
    tiktok: { score: number; issues: string[] };
    instagram: { score: number; issues: string[] };
  };
  lastAnalyzed: string;
};

type PrivacyCheckInput = {
  channelName: string;
  platform: "youtube" | "tiktok" | "instagram" | "other";
  hasFaceContent: boolean;
  usesRealName: boolean;
  usesPersonalPhoto: boolean;
  locationTagging: boolean;
  crossPlatformLinking: boolean;
  aiGeneratedContent: boolean;
  stockFootage: boolean;
  voiceOver: boolean;
  customBranding: boolean;
};

export default function AnonymityScoreChecker() {
  const [input, setInput] = useState<PrivacyCheckInput>({
    channelName: "",
    platform: "youtube",
    hasFaceContent: false,
    usesRealName: false,
    usesPersonalPhoto: false,
    locationTagging: false,
    crossPlatformLinking: false,
    aiGeneratedContent: true,
    stockFootage: true,
    voiceOver: true,
    customBranding: true,
  });
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [score, setScore] = useState<AnonymityScore | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    trackToolUsage('Anonymity Score Checker', 'tools');
  }, []);

  const calculateAnonymityScore = async () => {
    if (!input.channelName.trim()) {
      setError("Please enter a channel name");
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      trackToolUsage('Anonymity Score Checker', 'tools', 'analyze');
      
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Calculate scores based on inputs
      let identityExposure = 100;
      let metadataExposure = 100;
      let behavioralTracking = 100;
      
      // Identity exposure deductions
      if (input.hasFaceContent) identityExposure -= 40;
      if (input.usesRealName) identityExposure -= 30;
      if (input.usesPersonalPhoto) identityExposure -= 25;
      if (input.locationTagging) identityExposure -= 20;
      if (input.crossPlatformLinking) identityExposure -= 15;
      
      // Metadata exposure deductions
      if (input.aiGeneratedContent) metadataExposure -= 10;
      if (input.stockFootage) metadataExposure -= 15;
      if (input.voiceOver) metadataExposure -= 5;
      if (input.customBranding) metadataExposure -= 20;
      
      // Behavioral tracking deductions
      if (input.hasFaceContent) behavioralTracking -= 30;
      if (input.usesRealName) behavioralTracking -= 25;
      if (input.locationTagging) behavioralTracking -= 20;
      if (input.crossPlatformLinking) behavioralTracking -= 15;
      
      // Platform-specific calculations
      const youtubeScore = Math.max(0, 100 - (input.hasFaceContent ? 40 : 0) - (input.usesRealName ? 30 : 0) - (input.usesPersonalPhoto ? 25 : 0));
      const tiktokScore = Math.max(0, 100 - (input.hasFaceContent ? 50 : 0) - (input.locationTagging ? 20 : 0));
      const instagramScore = Math.max(0, 100 - (input.hasFaceContent ? 45 : 0) - (input.usesPersonalPhoto ? 30 : 0) - (input.locationTagging ? 25 : 0));
      
      const overallScore = Math.round((identityExposure + metadataExposure + behavioralTracking) / 3);
      
      let privacyLevel: "low" | "medium" | "high" | "maximum" = "low";
      if (overallScore >= 80) privacyLevel = "maximum";
      else if (overallScore >= 60) privacyLevel = "high";
      else if (overallScore >= 40) privacyLevel = "medium";
      
      const privacyRecommendations: string[] = [];
      const securityRecommendations: string[] = [];
      
      if (input.hasFaceContent) {
        privacyRecommendations.push("Replace face content with stock footage or AI-generated avatars");
        securityRecommendations.push("Use a VPN when uploading content");
      }
      if (input.usesRealName) {
        privacyRecommendations.push("Create a brand name or pseudonym for all platforms");
      }
      if (input.usesPersonalPhoto) {
        privacyRecommendations.push("Use a custom logo or brand avatar instead of personal photos");
      }
      if (input.locationTagging) {
        privacyRecommendations.push("Disable location tagging on all posts");
      }
      if (input.crossPlatformLinking) {
        privacyRecommendations.push("Keep platform accounts separate - don't link them");
      }
      
      if (privacyRecommendations.length === 0) {
        privacyRecommendations.push("Your anonymity setup looks good! Keep maintaining these practices.");
      }
      if (securityRecommendations.length === 0) {
        securityRecommendations.push("Consider using a password manager and 2FA for all accounts");
      }

      const result: AnonymityScore = {
        overallScore,
        privacyLevel,
        scoreBreakdown: {
          identityExposure,
          metadataExposure,
          behavioralTracking,
          platformRisk: Math.round((youtubeScore + tiktokScore + instagramScore) / 3),
        },
        privacyRecommendations,
        securityRecommendations,
        platformSpecific: {
          youtube: { score: youtubeScore, issues: input.hasFaceContent ? ["Face content detected"] : input.usesRealName ? ["Real name used"] : [] },
          tiktok: { score: tiktokScore, issues: input.hasFaceContent ? ["Face content detected"] : input.locationTagging ? ["Location tagging enabled"] : [] },
          instagram: { score: instagramScore, issues: input.hasFaceContent ? ["Face content detected"] : input.usesPersonalPhoto ? ["Personal photo used"] : [] },
        },
        lastAnalyzed: new Date().toLocaleString(),
      };

      setScore(result);
    } catch (err) {
      setError("Failed to analyze anonymity score. Please try again.");
      console.error("Anonymity score error:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-500";
    if (score >= 60) return "text-yellow-500";
    return "text-red-500";
  };

  const getPrivacyLevelColor = (level: string) => {
    switch (level) {
      case "maximum": return "bg-green-500";
      case "high": return "bg-emerald-500";
      case "medium": return "bg-yellow-500";
      default: return "bg-red-500";
    }
  };

  return (
    <>
      <SEO
        title="Anonymity Score Checker | Privacy-First Content Audit"
        description="Check your faceless content channel's anonymity score. Get privacy recommendations and security tips to protect your identity online."
        url="https://contentanonymity.com/tools/anonymity-score-checker"
        canonical="https://contentanonymity.com/tools/anonymity-score-checker"
        breadcrumbItems={[
          { name: 'Tools', url: 'https://contentanonymity.com/tools/all' },
          { name: 'Anonymity Score Checker', url: 'https://contentanonymity.com/tools/anonymity-score-checker' }
        ]}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          "name": "Anonymity Score Checker",
          "applicationCategory": "Privacy Tool",
          "operatingSystem": "Web",
          "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
          },
          "description": "Privacy audit tool for faceless content creators. Analyze anonymity risks and get actionable recommendations."
        }}
      />
      <Header />
      <main className="py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12">
              <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-primary/10 mb-4">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <h1 className="text-4xl font-bold mb-4">Anonymity Score Checker</h1>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Audit your faceless content channel's privacy level. Get personalized recommendations to protect your identity and maximize anonymity.
              </p>
            </div>

            <div className="grid lg:grid-cols-2 gap-8">
              <Card>
                <CardHeader>
                  <CardTitle>Privacy Audit Input</CardTitle>
                  <CardDescription>Enter your channel details to calculate anonymity score</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="channelName">Channel Name</Label>
                    <Input
                      id="channelName"
                      placeholder="e.g. Faceless Finance Channel"
                      value={input.channelName}
                      onChange={(e) => setInput({ ...input, channelName: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="platform">Platform</Label>
                    <Select
                      value={input.platform}
                      onValueChange={(value: any) => setInput({ ...input, platform: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select platform" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="youtube">YouTube</SelectItem>
                        <SelectItem value="tiktok">TikTok</SelectItem>
                        <SelectItem value="instagram">Instagram</SelectItem>
                        <SelectItem value="other">Other Platform</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-4">
                    <Label>Identity Exposure</Label>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm">Shows Face in Content</Label>
                        <Button
                          variant={input.hasFaceContent ? "default" : "outline"}
                          size="sm"
                          onClick={() => setInput({ ...input, hasFaceContent: !input.hasFaceContent })}
                        >
                          {input.hasFaceContent ? "Yes" : "No"}
                        </Button>
                      </div>
                      <div className="flex items-center justify-between">
                        <Label className="text-sm">Uses Real Name</Label>
                        <Button
                          variant={input.usesRealName ? "default" : "outline"}
                          size="sm"
                          onClick={() => setInput({ ...input, usesRealName: !input.usesRealName })}
                        >
                          {input.usesRealName ? "Yes" : "No"}
                        </Button>
                      </div>
                      <div className="flex items-center justify-between">
                        <Label className="text-sm">Uses Personal Photo</Label>
                        <Button
                          variant={input.usesPersonalPhoto ? "default" : "outline"}
                          size="sm"
                          onClick={() => setInput({ ...input, usesPersonalPhoto: !input.usesPersonalPhoto })}
                        >
                          {input.usesPersonalPhoto ? "Yes" : "No"}
                        </Button>
                      </div>
                      <div className="flex items-center justify-between">
                        <Label className="text-sm">Location Tagging</Label>
                        <Button
                          variant={input.locationTagging ? "default" : "outline"}
                          size="sm"
                          onClick={() => setInput({ ...input, locationTagging: !input.locationTagging })}
                        >
                          {input.locationTagging ? "Yes" : "No"}
                        </Button>
                      </div>
                      <div className="flex items-center justify-between">
                        <Label className="text-sm">Cross-Platform Linking</Label>
                        <Button
                          variant={input.crossPlatformLinking ? "default" : "outline"}
                          size="sm"
                          onClick={() => setInput({ ...input, crossPlatformLinking: !input.crossPlatformLinking })}
                        >
                          {input.crossPlatformLinking ? "Yes" : "No"}
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <Label>Content Creation Methods</Label>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm">AI-Generated Content</Label>
                        <Button
                          variant={input.aiGeneratedContent ? "default" : "outline"}
                          size="sm"
                          onClick={() => setInput({ ...input, aiGeneratedContent: !input.aiGeneratedContent })}
                        >
                          {input.aiGeneratedContent ? "Yes" : "No"}
                        </Button>
                      </div>
                      <div className="flex items-center justify-between">
                        <Label className="text-sm">Stock Footage</Label>
                        <Button
                          variant={input.stockFootage ? "default" : "outline"}
                          size="sm"
                          onClick={() => setInput({ ...input, stockFootage: !input.stockFootage })}
                        >
                          {input.stockFootage ? "Yes" : "No"}
                        </Button>
                      </div>
                      <div className="flex items-center justify-between">
                        <Label className="text-sm">Voice Over</Label>
                        <Button
                          variant={input.voiceOver ? "default" : "outline"}
                          size="sm"
                          onClick={() => setInput({ ...input, voiceOver: !input.voiceOver })}
                        >
                          {input.voiceOver ? "Yes" : "No"}
                        </Button>
                      </div>
                      <div className="flex items-center justify-between">
                        <Label className="text-sm">Custom Branding</Label>
                        <Button
                          variant={input.customBranding ? "default" : "outline"}
                          size="sm"
                          onClick={() => setInput({ ...input, customBranding: !input.customBranding })}
                        >
                          {input.customBranding ? "Yes" : "No"}
                        </Button>
                      </div>
                    </div>
                  </div>

                  {error && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}

                  <Button 
                    onClick={() => void calculateAnonymityScore()} 
                    className="w-full"
                    size="lg"
                    disabled={isAnalyzing || !input.channelName.trim()}
                  >
                    {isAnalyzing ? (
                      <>
                        <Shield className="mr-2 h-4 w-4 animate-pulse" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="mr-2 h-4 w-4" />
                        Calculate Anonymity Score
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {score && (
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Anonymity Score Results</CardTitle>
                      <CardDescription>Analysis completed at {score.lastAnalyzed}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="text-center mb-6">
                        <div className={`inline-flex items-center justify-center h-20 w-20 rounded-full ${getPrivacyLevelColor(score.privacyLevel)} mb-3`}>
                          <span className="text-3xl font-bold text-white">{score.overallScore}</span>
                        </div>
                        <Badge className="text-lg px-4 py-2" style={{ backgroundColor: getPrivacyLevelColor(score.privacyLevel) }}>
                          {score.privacyLevel.charAt(0).toUpperCase() + score.privacyLevel.slice(1)} Privacy Level
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="text-center p-4 bg-muted/30 rounded-lg">
                          <div className="text-2xl font-bold text-red-500">{score.scoreBreakdown.identityExposure}</div>
                          <div className="text-sm text-muted-foreground">Identity Exposure</div>
                        </div>
                        <div className="text-center p-4 bg-muted/30 rounded-lg">
                          <div className="text-2xl font-bold text-red-500">{score.scoreBreakdown.metadataExposure}</div>
                          <div className="text-sm text-muted-foreground">Metadata Exposure</div>
                        </div>
                        <div className="text-center p-4 bg-muted/30 rounded-lg">
                          <div className="text-2xl font-bold text-yellow-500">{score.scoreBreakdown.behavioralTracking}</div>
                          <div className="text-sm text-muted-foreground">Behavioral Tracking</div>
                        </div>
                        <div className="text-center p-4 bg-muted/30 rounded-lg">
                          <div className="text-2xl font-bold text-green-500">{score.scoreBreakdown.platformRisk}</div>
                          <div className="text-sm text-muted-foreground">Platform Risk</div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <h3 className="font-bold mb-2 flex items-center gap-2">
                            <Shield className="h-4 w-4 text-blue-500" /> Privacy Recommendations
                          </h3>
                          <ul className="space-y-2">
                            {score.privacyRecommendations.map((rec, idx) => (
                              <li key={idx} className="flex items-start gap-2 p-3 bg-muted/30 rounded-lg">
                                <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                                <span className="text-sm">{rec}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <h3 className="font-bold mb-2 flex items-center gap-2">
                            <AlertCircle className="h-4 w-4 text-orange-500" /> Security Recommendations
                          </h3>
                          <ul className="space-y-2">
                            {score.securityRecommendations.map((rec, idx) => (
                              <li key={idx} className="flex items-start gap-2 p-3 bg-muted/30 rounded-lg">
                                <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                                <span className="text-sm">{rec}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Platform-Specific Scores</CardTitle>
                      <CardDescription>Anonymity assessment by platform</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {(["youtube", "tiktok", "instagram"] as const).map((platform) => {
                        const platformScore = score.platformSpecific[platform];
                        return (
                          <div key={platform} className="space-y-2">
                            <div className="flex justify-between items-center">
                              <div className="flex items-center gap-2">
                                <Globe className="h-4 w-4" />
                                <span className="font-medium capitalize">{platform}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className={`font-bold ${getScoreColor(platformScore.score)}`}>{platformScore.score}/100</span>
                                <Badge variant={platformScore.score >= 80 ? "default" : "secondary"}>
                                  {platformScore.score >= 80 ? "Good" : platformScore.score >= 60 ? "Fair" : "Needs Improvement"}
                                </Badge>
                              </div>
                            </div>
                            <Progress value={platformScore.score} className="h-2" />
                            {platformScore.issues.length > 0 && (
                              <div className="text-xs text-muted-foreground">
                                Issues: {platformScore.issues.join(", ")}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}