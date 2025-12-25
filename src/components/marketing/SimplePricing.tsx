import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { useNavigate } from "react-router-dom";

export function SimplePricing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-background py-20 px-4">
      <div className="max-w-2xl w-full">
        <h2 className="text-4xl md:text-5xl font-light text-center mb-8 text-foreground">
          One Plan. Everything Included.
        </h2>
        <p className="text-xl text-muted-foreground font-light text-center mb-12">
          No tiers. No limits. Just intelligence.
        </p>
        
        <div className="glass-card rounded-2xl p-12 border border-glass-border">
          <div className="text-center mb-8">
            <div className="text-6xl font-light text-foreground mb-2">
              $499
            </div>
            <p className="text-muted-foreground">per month</p>
          </div>

          <div className="space-y-4 mb-12">
            {[
              "Unlimited Newton conversations",
              "Unlimited autonomous agents",
              "All integrations included",
              "Full compliance suite",
              "Priority support",
              "Custom deployments",
            ].map((feature) => (
              <div key={feature} className="flex items-center gap-3">
                <div className="h-5 w-5 rounded-full bg-success/20 flex items-center justify-center flex-shrink-0">
                  <Check className="h-3 w-3 text-success" />
                </div>
                <span className="text-foreground">{feature}</span>
              </div>
            ))}
          </div>

          <Button 
            size="lg" 
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
            onClick={() => navigate("/dashboard")}
          >
            Start Now
          </Button>
          
          <p className="text-center text-xs text-muted-foreground mt-6">
            30-day trial. Cancel anytime.
          </p>
        </div>
      </div>
    </div>
  );
}
