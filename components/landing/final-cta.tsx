import { Reveal } from "@/components/shared/reveal";
import { GradientButton } from "@/components/shared/gradient-button";

export function FinalCta() {
  return (
    <section aria-labelledby="cta-title" className="relative px-5 pt-12 pb-28 md:pb-36">
      <Reveal>
        <div className="relative mx-auto max-w-[1100px] overflow-hidden rounded-[28px] border border-line bg-surface px-6 py-16 text-center sm:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_90%_at_50%_0%,rgba(86,103,255,0.3),transparent_70%),radial-gradient(40%_60%_at_85%_100%,rgba(77,47,249,0.18),transparent_70%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-accent-2/60 to-transparent"
          />
          <h2
            id="cta-title"
            className="relative text-balance text-4xl font-semibold tracking-[-0.03em] text-fg sm:text-5xl md:text-6xl"
          >
            Make every <span className="text-gradient">token</span> count.
          </h2>
          <p className="relative mx-auto mt-5 max-w-md text-pretty text-base leading-relaxed text-fg-2 sm:text-lg">
            Start exploring your prompts with TokenLab.
          </p>
          <div className="relative mt-9 flex justify-center">
            <GradientButton href="/playground">Launch Playground</GradientButton>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
