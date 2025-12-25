import { useState, useRef, useEffect } from "react";
import { Brain, Workflow, Shield } from "lucide-react";
import { NewtonLogo } from "@/components/NewtonLogo";

export function MaterialsShowcase() {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.2 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div ref={sectionRef} className="min-h-screen flex items-center justify-center bg-background py-20 px-4">
      <div className="max-w-7xl w-full">
        <h2 className="text-4xl md:text-5xl font-light text-center mb-8 text-foreground">
          Materials & Craft
        </h2>
        <p className="text-xl text-muted-foreground font-light text-center mb-20 max-w-2xl mx-auto">
          Three foundational elements, perfectly integrated
        </p>
        
        <div className="grid md:grid-cols-3 gap-8">
          {/* Newton Intelligence */}
          <div 
            className={`glass-card rounded-2xl p-8 border border-glass-border transition-all duration-1000 hover:scale-105 ${
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'
            }`}
          >
            <div className="mb-6 flex justify-center">
              <NewtonLogo size={64} />
            </div>
            <h3 className="text-2xl font-light text-foreground mb-4 text-center">
              Newton
            </h3>
            <p className="text-muted-foreground text-center mb-6 leading-relaxed">
              Natural language interface to your entire operation. Understands context, learns patterns, suggests actions.
            </p>
            <div className="h-48 bg-newton-glass/50 rounded-lg border border-newton-glass-border flex items-center justify-center">
              <Brain className="h-16 w-16 text-newton-accent animate-breathing" />
            </div>
          </div>

          {/* Agent Orchestration */}
          <div 
            className={`glass-card rounded-2xl p-8 border border-glass-border transition-all duration-1000 delay-200 hover:scale-105 ${
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'
            }`}
          >
            <div className="mb-6 flex justify-center">
              <div className="h-16 w-16 rounded-full bg-gradient-to-br from-newton-primary to-newton-accent flex items-center justify-center">
                <Workflow className="h-8 w-8 text-white" />
              </div>
            </div>
            <h3 className="text-2xl font-light text-foreground mb-4 text-center">
              Agents
            </h3>
            <p className="text-muted-foreground text-center mb-6 leading-relaxed">
              Visual pipeline builder that transforms conversations into automated workflows. No code required.
            </p>
            <div className="h-48 bg-newton-glass/50 rounded-lg border border-newton-glass-border p-4 flex items-center justify-center">
              <div className="flex items-center gap-2">
                <div className="h-12 w-12 rounded bg-newton-primary/20 border border-newton-primary/40" />
                <div className="h-px w-8 bg-newton-accent/40" />
                <div className="h-12 w-12 rounded bg-newton-accent/20 border border-newton-accent/40" />
                <div className="h-px w-8 bg-success/40" />
                <div className="h-12 w-12 rounded bg-success/20 border border-success/40" />
              </div>
            </div>
          </div>

          {/* Compliance */}
          <div 
            className={`glass-card rounded-2xl p-8 border border-glass-border transition-all duration-1000 delay-[400ms] hover:scale-105 ${
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'
            }`}
          >
            <div className="mb-6 flex justify-center">
              <div className="h-16 w-16 rounded-full bg-gradient-to-br from-success to-newton-accent flex items-center justify-center">
                <Shield className="h-8 w-8 text-white" />
              </div>
            </div>
            <h3 className="text-2xl font-light text-foreground mb-4 text-center">
              Compliance
            </h3>
            <p className="text-muted-foreground text-center mb-6 leading-relaxed">
              Audit trails, validation checks, and regulatory compliance built into every action. Invisible until needed.
            </p>
            <div className="h-48 bg-newton-glass/50 rounded-lg border border-newton-glass-border p-4">
              <div className="space-y-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-success animate-pulse" style={{ animationDelay: `${i * 0.3}s` }} />
                    <div className="h-2 flex-1 bg-success/20 rounded" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
