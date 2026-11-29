import { BarChart3, Cpu, PenLine } from "lucide-react";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";

const STEPS = [
  {
    icon: PenLine,
    title: "Write or paste a prompt.",
    body: "Drop in a system prompt, a code snippet or a whole document. Nothing leaves your browser.",
  },
  {
    icon: Cpu,
    title: "Choose an AI model.",
    body: "Pick from providers like OpenAI, Anthropic, Google and more to set context size and pricing.",
  },
  {
    icon: BarChart3,
    title: "Explore tokens, context usage and estimated cost.",
    body: "Watch segments, context utilization and cost update live as you edit.",
  },
] as const;

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="relative px-5 py-24 md:py-32">
      <div className="mx-auto max-w-[1100px]">
        <Reveal>
          <SectionHeading id="how-title" eyebrow="How it works" title="From prompt to insight in three steps." />
        </Reveal>

        <div className="relative mt-14 md:mt-20">
          {/* Connector line (desktop) */}
          <div
            aria-hidden="true"
            className="absolute top-[26px] right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-transparent via-accent/50 to-transparent md:block"
          />
          <ol className="relative grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <Reveal delay={i * 0.1} className="flex flex-col items-center text-center">
                  <span className="relative z-10 flex size-[52px] items-center justify-center rounded-2xl border border-line bg-surface text-accent-2 shadow-[0_0_40px_-8px_rgba(86,103,255,0.55)]">
                    <step.icon className="size-5" aria-hidden="true" />
                    <span
                      aria-hidden="true"
                      className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-brand font-mono text-[11px] font-semibold text-white"
                    >
                      {i + 1}
                    </span>
                  </span>
                  <h3 className="mt-6 max-w-[22ch] text-balance text-lg font-semibold tracking-tight text-fg">
                    {step.title}
                  </h3>
                  <p className="mt-2 max-w-[34ch] text-pretty text-[15px] leading-relaxed text-fg-2">
                    {step.body}
                  </p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
