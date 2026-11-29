import Link from "next/link";
import { TokenLabLogo } from "@/components/shared/logo";
import { GITHUB_URL } from "@/lib/config";

export function Footer() {
  return (
    <footer className="border-t border-white/[0.07] bg-black px-5 py-12">
      <div className="mx-auto flex max-w-[1100px] flex-col gap-10 md:flex-row md:items-start md:justify-between">
        <div>
          <TokenLabLogo />
          <p className="mt-3 text-sm text-fg-2">Every token counts.</p>
          <p className="mt-1 text-sm text-fg-2">An open-source project.</p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
          <Link href="/playground" className="text-fg-2 transition-colors hover:text-fg">
            Playground
          </Link>
          <Link href="#features" className="text-fg-2 transition-colors hover:text-fg">
            Features
          </Link>
          <Link href="#how-it-works" className="text-fg-2 transition-colors hover:text-fg">
            How it works
          </Link>
          {GITHUB_URL && (
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-fg-2 transition-colors hover:text-fg"
            >
              GitHub
            </a>
          )}
        </nav>
      </div>

      <div className="mx-auto mt-10 max-w-[1100px] border-t border-white/[0.05] pt-6 text-xs leading-relaxed text-fg-2">
        Hero inspired by the 21st.dev “Modern and Stunning Hero Section” component. Walking characters and
        artwork are original to TokenLab. Landing-page sample visuals use illustrative demo data; the playground uses
        OpenRouter&apos;s public catalogue, whose prices are reference prices. Provider names and logos are trademarks
        of their respective owners, are used only to identify models, and imply no affiliation or endorsement. Logo
        artwork from Lobe Icons (MIT).
      </div>
    </footer>
  );
}
