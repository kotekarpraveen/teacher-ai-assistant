import { LandingHeader } from "../components/landing/LandingHeader";
import { HeroSection } from "../components/landing/HeroSection";
import { FeaturesSection } from "../components/landing/FeaturesSection";
import { CurriculumSection } from "../components/landing/CurriculumSection";
import { LandingFooter } from "../components/landing/LandingFooter";

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8FF] text-slate-900 selection:bg-[#E8E6FF] selection:text-[#30276F] overflow-x-hidden">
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
