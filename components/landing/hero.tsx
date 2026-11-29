import { HeroSection } from "@/components/ui/modren-and-stunning-hero-section";

const ROTATING_WORDS = [
  "AI prompts",
  "token usage",
  "system instructions",
  "context window",
  "API costs",
  "code generation prompts",
] as const;

export function Hero() {
  return (
    <HeroSection
      eyebrow="The open-source AI developer playground"
      headline={{ line1: "Understand your prompts.", line2: "Every token counts." }}
      description="Visualize tokens, compare AI models, explore context windows and understand the cost of every prompt. Built for developers who want to make every token count."
      primaryCta={{ label: "Launch Playground", href: "/playground" }}
      secondaryCta={{ label: "Explore Features", href: "#features" }}
      composer={{
        heading: "Meet your prompts on a deeper level.",
        description: "A visual workspace for exploring the economics and mechanics of AI.",
        prefix: "Analyze your",
        words: ROTATING_WORDS,
        button: { label: "Start", href: "/playground" },
        note: "no signup · no API key · just tokens",
      }}
    />
  );
}
