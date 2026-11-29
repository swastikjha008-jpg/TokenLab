"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { buttonVariants } from "@/components/ui/button";
import { usePrefersReducedMotion } from "@/hooks/use-reduced-motion";
import { clamp } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface Cta {
  label: string;
  href: string;
}

export interface HeroSectionProps {
  eyebrow: string;
  headline: { line1: string; line2: string };
  description: string;
  primaryCta: Cta;
  secondaryCta: Cta;
  composer: {
    heading: string;
    description: string;
    prefix: string;
    words: readonly string[];
    button: Cta;
    note?: string;
  };
}

type Lane = 0 | 1 | 2;

/** Immutable description of a walking character. */
interface WalkerSpec {
  id: number;
  label: string;
  color: string;
  lane: Lane;
  dir: 1 | -1;
  /** px / second */
  speed: number;
  scale: number;
  /** Leg swing period in seconds. */
  step: number;
  /** Starting position as a 0–1 fraction of the stage width. */
  x0: number;
  bobAmp: number;
  bobFreq: number;
  phase: number;
}

/** Mutable per-frame state of a walker. */
interface WalkerState {
  x: number;
}

/* ------------------------------------------------------------------ */
/* Crowd                                                               */
/* ------------------------------------------------------------------ */

const MAX_WALKERS = 16;
const WALKER_MARGIN = 70;
const PALETTE = ["#3B82F6", "#8B5CF6", "#06B6D4", "#10B981", "#F59E0B", "#EC4899"] as const;
const LABELS = ["tok", "en", " the", "AI", "{ }", "0x", "→", "lab", ".", " of", "cost", "ctx"] as const;

/** Per lane: bottom offset (px), base scale, opacity, speed range (px/s). */
const LANES: Record<Lane, { lift: number; scale: number; opacity: number; speed: [number, number]; z: number }> = {
  0: { lift: 0, scale: 1.02, opacity: 1, speed: [34, 52], z: 3 },
  1: { lift: 14, scale: 0.8, opacity: 0.72, speed: [24, 38], z: 2 },
  2: { lift: 26, scale: 0.62, opacity: 0.45, speed: [16, 28], z: 1 },
};

/** Small deterministic PRNG so server and client render the same crowd. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createWalkers(count: number): WalkerSpec[] {
  const rand = mulberry32(2024);
  return Array.from({ length: count }, (_, i) => {
    const lane = (i % 3) as Lane;
    const cfg = LANES[lane];
    const [minSpeed, maxSpeed] = cfg.speed;
    const speed = minSpeed + rand() * (maxSpeed - minSpeed);
    return {
      id: i,
      label: LABELS[i % LABELS.length],
      color: PALETTE[(i * 5 + 1) % PALETTE.length],
      lane,
      dir: rand() > 0.32 ? 1 : -1,
      speed,
      scale: cfg.scale * (0.92 + rand() * 0.16),
      step: clamp(1.9 - speed / 38, 0.38, 0.9),
      // Golden-ratio spacing keeps any prefix of the crowd evenly spread.
      x0: (i * 0.6180339887 + 0.07) % 1,
      bobAmp: 2.2 + rand() * 1.6,
      bobFreq: 7 + rand() * 4,
      phase: rand() * Math.PI * 2,
    };
  });
}

function Walker({
  spec,
  registerRef,
}: {
  spec: WalkerSpec;
  registerRef: (el: HTMLDivElement | null) => void;
}) {
  const lane = LANES[spec.lane];
  const style = {
    "--c": spec.color,
    "--dir": spec.dir,
    "--s": spec.scale,
    "--step": `${spec.step}s`,
    "--walker-opacity": lane.opacity,
    zIndex: lane.z,
  } as CSSProperties;

  return (
    <div ref={registerRef} className="walker" style={style} aria-hidden="true">
      <div className="walker-flip">
        <span className="walker-leg walker-leg-a" style={{ left: 11 }} />
        <span className="walker-leg walker-leg-b" style={{ left: 27 }} />
        <div className="walker-body">
          <span className="walker-eye" style={{ left: 20 }} />
          <span className="walker-eye" style={{ left: 31 }} />
          <span className="walker-label">{spec.label}</span>
        </div>
      </div>
      <span className="walker-shadow" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Typing effect                                                       */
/* ------------------------------------------------------------------ */

/**
 * Types and deletes the rotating words. Starts on the first word (so SSR
 * output is meaningful), then cycles. Every timer is cleared on cleanup.
 */
function useTypewriter(words: readonly string[], enabled: boolean): string {
  const [text, setText] = useState(words[0] ?? "");

  useEffect(() => {
    if (!enabled || words.length === 0) return;

    let wordIndex = 0;
    let charIndex = words[0].length;
    let deleting = true;
    let timer: ReturnType<typeof setTimeout>;

    const step = () => {
      const word = words[wordIndex];

      if (deleting) {
        charIndex -= 1;
        setText(word.slice(0, Math.max(0, charIndex)));
        if (charIndex <= 0) {
          deleting = false;
          wordIndex = (wordIndex + 1) % words.length;
          timer = setTimeout(step, 320);
        } else {
          timer = setTimeout(step, 26);
        }
        return;
      }

      charIndex += 1;
      setText(word.slice(0, charIndex));
      if (charIndex >= word.length) {
        deleting = true;
        timer = setTimeout(step, 1700);
      } else {
        // Slight, deterministic jitter so typing feels human.
        timer = setTimeout(step, 52 + ((charIndex * 37) % 40));
      }
    };

    timer = setTimeout(step, 2200);
    return () => clearTimeout(timer);
  }, [words, enabled]);

  return enabled ? text : (words[0] ?? "");
}

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

export function HeroSection({
  eyebrow,
  headline,
  description,
  primaryCta,
  secondaryCta,
  composer,
}: HeroSectionProps) {
  const reduced = usePrefersReducedMotion();

  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const walkerEls = useRef<(HTMLDivElement | null)[]>([]);

  const specs = useMemo(() => createWalkers(MAX_WALKERS), []);
  const typed = useTypewriter(composer.words, !reduced);

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const orb = orbRef.current;
    const glow = glowRef.current;
    if (!root || !stage) return;

    const els = walkerEls.current;
    const state: WalkerState[] = specs.map(() => ({ x: 0 }));
    const pointer = { x: 0, y: 0, cx: 0, cy: 0 };

    let width = stage.clientWidth;
    let active = 0;
    let raf = 0;
    let last = 0;

    const place = (i: number, seconds: number) => {
      const el = els[i];
      if (!el) return;
      const spec = specs[i];
      // Absolute-value sine gives a stepping bounce rather than a float.
      const bob = reduced ? 0 : Math.abs(Math.sin(seconds * spec.bobFreq + spec.phase)) * spec.bobAmp;
      el.style.transform = `translate3d(${state[i].x.toFixed(1)}px, ${(-LANES[spec.lane].lift - bob).toFixed(1)}px, 0)`;
    };

    const layout = () => {
      width = stage.clientWidth;
      active = clamp(Math.round(width / 105), 6, specs.length);
      specs.forEach((spec, i) => {
        const el = els[i];
        if (!el) return;
        if (i >= active) {
          el.style.display = "none";
          return;
        }
        el.style.display = "";
        state[i].x = spec.x0 * (width + WALKER_MARGIN * 2) - WALKER_MARGIN;
        place(i, 0);
      });
      stage.classList.add("crowd-ready");
    };

    const applyParallax = () => {
      const { cx, cy } = pointer;
      if (orb) orb.style.transform = `translate3d(${(cx * -22).toFixed(1)}px, ${(cy * -14).toFixed(1)}px, 0)`;
      if (glow) glow.style.transform = `translate3d(${(cx * 12).toFixed(1)}px, ${(cy * 8).toFixed(1)}px, 0)`;
      stage.style.transform = `translate3d(${(cx * 14).toFixed(1)}px, 0, 0)`;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      const seconds = now / 1000;

      for (let i = 0; i < active; i++) {
        const spec = specs[i];
        const s = state[i];
        s.x += spec.dir * spec.speed * dt;
        if (spec.dir === 1 && s.x > width + WALKER_MARGIN) s.x = -WALKER_MARGIN;
        else if (spec.dir === -1 && s.x < -WALKER_MARGIN) s.x = width + WALKER_MARGIN;
        place(i, seconds);
      }

      pointer.cx += (pointer.x - pointer.cx) * 0.06;
      pointer.cy += (pointer.y - pointer.cy) * 0.06;
      applyParallax();
    };

    const start = () => {
      if (raf || reduced) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    layout();

    const resizeObserver = new ResizeObserver(layout);
    resizeObserver.observe(stage);

    let intersectionObserver: IntersectionObserver | undefined;
    const onVisibility = () => (document.hidden ? stop() : start());
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onPointerLeave = () => {
      pointer.x = 0;
      pointer.y = 0;
    };

    if (!reduced) {
      // Only animate while the hero is on screen.
      intersectionObserver = new IntersectionObserver(
        ([entry]) => (entry.isIntersecting ? start() : stop()),
        { threshold: 0 },
      );
      intersectionObserver.observe(root);
      document.addEventListener("visibilitychange", onVisibility);
      root.addEventListener("pointermove", onPointerMove, { passive: true });
      root.addEventListener("pointerleave", onPointerLeave);
    } else {
      // Static crowd: render once, no loop, no parallax.
      orb?.style.removeProperty("transform");
      glow?.style.removeProperty("transform");
      stage.style.removeProperty("transform");
    }

    return () => {
      stop();
      resizeObserver.disconnect();
      intersectionObserver?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [specs, reduced]);

  const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

  return (
    <section
      ref={rootRef}
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-svh flex-col overflow-hidden bg-black"
    >
      {/* Background: glow, rotating orb */}
      <div ref={glowRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="hero-glow absolute inset-0" />
      </div>
      <div
        ref={orbRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-[6%] left-1/2 -z-10 size-[min(96vw,780px)] -translate-x-1/2"
      >
        <div className="hero-orb" />
        <div className="hero-orb-ring" />
      </div>

      {/* Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-5 pt-24 pb-[140px] text-center sm:pt-28">
        <p
          className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-fg-2 sm:text-xs"
          style={delay(0)}
        >
          <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-2 shadow-[0_0_10px_#78b8f9]" />
          {eyebrow}
        </p>

        <h1
          id="hero-title"
          className="animate-fade-up mt-6 text-balance text-[44px] leading-[1.04] font-semibold tracking-[-0.035em] text-fg sm:text-6xl lg:text-[72px]"
          style={delay(80)}
        >
          <span className="block">{headline.line1}</span>
          <span className="relative mt-1 inline-block pb-3">
            <span className="text-gradient">{headline.line2}</span>
            <span aria-hidden="true" className="hero-underline" />
          </span>
        </h1>

        <p
          className="animate-fade-up mt-5 max-w-2xl text-pretty text-base leading-relaxed text-fg-2 sm:text-lg"
          style={delay(160)}
        >
          {description}
        </p>

        <div
          className="animate-fade-up mt-7 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row"
          style={delay(240)}
        >
          <Link
            href={primaryCta.href}
            className={buttonVariants({
              variant: "primary",
              size: "lg",
              className: "group w-full sm:w-auto",
            })}
          >
            <span className="relative z-10">{primaryCta.label}</span>
            <ArrowRight
              aria-hidden="true"
              className="relative z-10 size-4 transition-transform duration-200 group-hover:translate-x-0.5"
            />
          </Link>
          <Link
            href={secondaryCta.href}
            className={buttonVariants({
              variant: "outline",
              size: "lg",
              className: "w-full bg-black/30 sm:w-auto",
            })}
          >
            {secondaryCta.label}
          </Link>
        </div>

        {/* Animated composer */}
        <div className="animate-fade-up mt-10 w-full max-w-2xl sm:mt-12" style={delay(340)}>
          <h2 className="text-lg font-medium tracking-tight text-fg sm:text-xl">{composer.heading}</h2>
          <p className="mt-1.5 mb-5 text-sm text-fg-2">{composer.description}</p>

          <div className="composer-border p-2 pl-5 sm:p-2.5 sm:pl-6">
            <div className="flex items-center gap-3">
              <p className="flex min-w-0 flex-1 items-center text-left font-mono text-[14px] sm:text-base">
                <span className="sr-only">
                  {composer.prefix} {composer.words.join(", ")}
                </span>
                <span aria-hidden="true" className="shrink-0 whitespace-pre text-fg-2">
                  {composer.prefix}{" "}
                </span>
                <span aria-hidden="true" className="truncate text-fg">
                  {typed}
                </span>
                <span aria-hidden="true" className="caret" />
              </p>
              <Link
                href={composer.button.href}
                className={buttonVariants({
                  variant: "primary",
                  size: "md",
                  className: "group shrink-0 rounded-xl",
                })}
              >
                <span className="relative z-10">{composer.button.label}</span>
                <ArrowRight
                  aria-hidden="true"
                  className="relative z-10 size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                />
              </Link>
            </div>
          </div>

          {composer.note && (
            <p
              aria-hidden="true"
              className="mt-3 -rotate-1 font-hand text-[22px] leading-none text-accent-2/90"
            >
              {composer.note}
            </p>
          )}
        </div>
      </div>

      {/* Crowd stage — fixed height, reserved by the content's bottom padding,
          so the walkers never overlap the sections below. */}
      <div
        ref={stageRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[132px] will-change-transform"
      >
        <div className="crowd-floor absolute inset-x-0 bottom-0 h-24" />
        {specs.map((spec) => (
          <Walker
            key={spec.id}
            spec={spec}
            registerRef={(el) => {
              walkerEls.current[spec.id] = el;
            }}
          />
        ))}
      </div>

      {/* Seamless fade into the next section */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16 bg-gradient-to-b from-transparent to-black"
      />
    </section>
  );
}
