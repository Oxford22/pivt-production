import { MarketingHero } from "@/components/marketing/MarketingHero";
import { ProblemSolutionSplit } from "@/components/marketing/ProblemSolutionSplit";
import { MaterialsShowcase } from "@/components/marketing/MaterialsShowcase";
import { IntegrationConstellation } from "@/components/marketing/IntegrationConstellation";
import { NewtonLiveDemo } from "@/components/marketing/NewtonLiveDemo";
import { TechnicalSpecs } from "@/components/marketing/TechnicalSpecs";
import { SimplePricing } from "@/components/marketing/SimplePricing";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <MarketingHero />
      <ProblemSolutionSplit />
      <MaterialsShowcase />
      <IntegrationConstellation />
      <NewtonLiveDemo />
      <TechnicalSpecs />
      <SimplePricing />
      
      {/* Minimal Footer */}
      <footer className="border-t border-border bg-background py-12">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-sm text-muted-foreground">
            © 2024 PIVT. Designed in California.
          </p>
          <div className="flex gap-8 text-sm text-muted-foreground">
            <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
            <a href="#" className="hover:text-foreground transition-colors">Terms</a>
            <a href="#" className="hover:text-foreground transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
