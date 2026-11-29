import type { Metadata, Viewport } from "next";
import { Caveat, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["500", "600"],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const DESCRIPTION =
  "Visualize tokens, compare AI models, explore context windows and understand the cost of every prompt. An open-source AI developer playground.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "TokenLab",
  openGraph: {
    type: "website",
    siteName: "TokenLab",
    title: "TokenLab — Every token counts.",
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: "TokenLab — Every token counts.", description: DESCRIPTION },
  title: {
    default: "TokenLab — Every token counts.",
    template: "%s · TokenLab",
  },
  description:
    "Visualize tokens, compare AI models, explore context windows and understand the cost of every prompt. An open-source AI developer playground.",
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} ${caveat.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-black font-sans text-fg">
        {children}
      </body>
    </html>
  );
}
