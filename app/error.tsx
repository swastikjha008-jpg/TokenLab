"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-5 bg-black px-6 text-center">
      <p className="font-mono text-xs tracking-[0.2em] text-fg-2 uppercase">Something went wrong</p>
      <h1 className="text-3xl font-semibold tracking-[-0.03em] text-fg sm:text-4xl">This page hit an error.</h1>
      <p className="max-w-md text-[15px] leading-relaxed text-fg-2">
        Your prompts are stored only in your browser, so nothing was lost. Try again, or head back home.
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="h-10 rounded-[10px] bg-white px-5 text-sm font-medium text-black transition-opacity hover:opacity-90"
        >
          Try again
        </button>
        <Link href="/" className="inline-flex h-10 items-center rounded-[10px] border border-line px-5 text-sm text-fg hover:bg-white/[0.04]">
          Home
        </Link>
      </div>
    </main>
  );
}
