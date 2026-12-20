import { LandingHeader } from "../components/landing/LandingHeader";
import { HeroSection } from "../components/landing/HeroSection";
import { FeaturesSection } from "../components/landing/FeaturesSection";
import { CurriculumSection } from "../components/landing/CurriculumSection";
import { LandingFooter } from "../components/landing/LandingFooter";

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--app-canvas)] text-[var(--app-text)] selection:bg-[#DCE9DD] selection:text-[#183629] overflow-x-hidden">
      <LandingHeader />
      <main className="flex-1 w-full max-w-full overflow-x-hidden">
        <HeroSection />
        <FeaturesSection />
        <CurriculumSection />
      </main>
      <LandingFooter />
    </div>
  );
}
