import { LandingNavigation } from "@/components/landing/landing-navigation";
import { Hero } from "@/components/landing/hero";
import { ProductPreview } from "@/components/landing/product-preview";
import { FeaturesGrid } from "@/components/landing/features-grid";
import { HowItWorks } from "@/components/landing/how-it-works";
import { FinalCta } from "@/components/landing/final-cta";
import { Footer } from "@/components/landing/footer";

export default function HomePage() {
  return (
    <>
      <LandingNavigation />
      <main className="flex-1 bg-black">
        <Hero />
        <ProductPreview />
        <FeaturesGrid />
        <HowItWorks />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
