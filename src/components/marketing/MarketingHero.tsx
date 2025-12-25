import { useState, useEffect } from "react";
import { NewtonLogo } from "@/components/NewtonLogo";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function MarketingHero() {
  const [showOpening, setShowOpening] = useState(true);
  const [showHero, setShowHero] = useState(false);

  useEffect(() => {
    // Opening statement fades in
    const openingTimer = setTimeout(() => {
      setShowOpening(false);
      setShowHero(true);
    }, 3000);

    return () => clearTimeout(openingTimer);
  }, []);

  if (showOpening) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-2xl md:text-3xl text-foreground/80 font-light animate-fade-in text-center px-4">
          Operations shouldn't be complicated.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 animate-fade-in">
      <div className="mb-8 animate-breathing">
        <NewtonLogo size={120} />
      </div>
      
      <h1 className="text-5xl md:text-7xl font-light text-foreground mb-6 text-center">
        PIVT
      </h1>
      
      <p className="text-xl md:text-2xl text-muted-foreground font-light mb-12 text-center max-w-2xl">
        Autonomous operations intelligence.<br />
        Designed to disappear.
      </p>
      
      <Button 
        size="lg"
        className="group bg-primary hover:bg-primary/90 text-primary-foreground"
      >
        Experience Newton
        <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
      </Button>
    </div>
  );
}
