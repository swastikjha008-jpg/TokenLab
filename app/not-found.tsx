import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-5 bg-black px-6 text-center">
      <p className="font-mono text-xs tracking-[0.2em] text-fg-2 uppercase">404</p>
      <h1 className="text-3xl font-semibold tracking-[-0.03em] text-fg sm:text-4xl">Token not found.</h1>
      <p className="max-w-md text-[15px] leading-relaxed text-fg-2">That page doesn&apos;t exist. Every token counts, but this one doesn&apos;t.</p>
      <Link href="/playground" className="inline-flex h-10 items-center rounded-[10px] bg-white px-5 text-sm font-medium text-black hover:opacity-90">
        Open the playground
      </Link>
    </main>
  );
}
