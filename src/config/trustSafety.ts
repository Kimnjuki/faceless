export type TrustSection = {
  id: string;
  title: string;
  description: string;
  iconName: string;
  color: string;
  content: { title: string; text: string; list?: string[] }[];
  related: { label: string; href: string }[];
};

export const trustSections: TrustSection[] = [
  {
    id: "editorial-standards",
    title: "Editorial Standards",
    description: "How we create, review, and fact-check content at ContentAnonymity.",
    iconName: "FileText",
    color: "from-blue-500 to-cyan-500",
    content: [
      {
        title: "Accuracy & Sources",
        text: "Every guide, template, and case study on ContentAnonymity is written by independent creators with real faceless channels. We cite sources, note limitations, and update content quarterly. If you spot an error, email us at editorial@contentanonymity.com.",
      },
      {
        title: "Independence",
        text: "Our reviews and recommendations are editorially independent. We may earn affiliate revenue from tool providers, but this never influences our recommendations or editorial direction. See our full affiliate disclosure.",
        list: ["Link to affiliate disclosure page"],
      },
    ],
    related: [
      { label: "Privacy Policy", href: "/privacy-policy" },
      { label: "Affiliate Disclosure", href: "/affiliate-disclosure" },
    ],
  },
  {
    id: "ai-use-policy",
    title: "AI Use Policy",
    description: "How we and our community use AI responsibly and ethically.",
    iconName: "AlertTriangle",
    color: "from-violet-500 to-purple-500",
    content: [
      {
        title: "Our Approach",
        text: "We use AI as an assistant, not an autopilot. All content on our platform is reviewed, edited, and approved by human creators. AI outputs are treated as drafts, never final.",
      },
      {
        title: "For Our Community",
        text: "When you use AI tools on our platform, you remain responsible for the final output. Always:",
        list: [
          "Review and fact-check AI-generated content",
          "Disclose AI assistance where platform rules require it",
          "Respect original source rights and attribution",
          "Run plagiarism and copyright checks before publishing",
        ],
      },
    ],
    related: [
      { label: "AI Workflows Guide", href: "/faceless-content/ai-workflows" },
      { label: "Quality Control Guide", href: "/faceless-content/quality-control" },
    ],
  },
  {
    id: "copyright",
    title: "Copyright & DMCA",
    description: "Our policies on intellectual property and rights management.",
    iconName: "Scale",
    color: "from-amber-500 to-orange-500",
    content: [
      {
        title: "Rights & Ownership",
        text: "Content published through ContentAnonymity remains the property of the anonymous creator who published it. We provide tools to help you respect copyright — use them responsibly.",
      },
      {
        title: "Platform Policies",
        text: "Each distribution platform (YouTube, TikTok, Instagram, etc.) has its own copyright and IP policies. We recommend reviewing platform guidelines before using third-party assets. For DMCA takedown requests, contact legal@contentanonymity.com.",
      },
    ],
    related: [
      { label: "Threat Models Guide", href: "/privacy/threat-models" },
      { label: "YouTube Playbook", href: "/faceless-content/youtube" },
    ],
  },
  {
    id: "affiliate",
    title: "Affiliate Disclosure",
    description: "Transparency about our affiliate relationships and compensation.",
    iconName: "CheckCircle",
    color: "from-emerald-500 to-teal-500",
    content: [
      {
        title: "Full Transparency",
        text: "Some links on our site are affiliate links. When you click and purchase, we may earn a small commission at no extra cost to you. These commissions help keep our free resources free.",
        list: ["Link to full affiliate disclosure page"],
      },
    ],
    related: [
      { label: "Tool Comparison Hub", href: "/compare/best-ai-video-generators-for-faceless-content" },
    ],
  },
  {
    id: "privacy",
    title: "Privacy & Safety Guidelines",
    description: "How we protect your identity and what you can do to stay safe.",
    iconName: "Shield",
    color: "from-pink-500 to-rose-500",
    content: [
      {
        title: "Our Privacy Promise",
        text: "We never require your real name to sign up. We mask IP addresses in our logs, support VPN/Tor access, and offer cryptocurrency payment options. Your identity is never sold or shared.",
      },
      {
        title: "For Your Safety",
        text: "Even with our privacy-first infrastructure, you control how much information you reveal. Best practices:",
        list: [
          "Use a dedicated email and pseudonym for your creator brand",
          "Route traffic through a trusted VPN at all times",
          "Keep personal and creator social accounts separate",
          "Review our Privacy Policy before signing up",
        ],
      },
      {
        title: "Threat Modeling",
        text: "For creators working on sensitive topics, review our threat models guide for platform-specific risks and mitigation strategies.",
      },
    ],
    related: [
      { label: "Privacy Policy", href: "/privacy-policy" },
      { label: "Threat Models Guide", href: "/privacy/threat-models" },
    ],
  },
];
