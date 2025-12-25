import { useEffect, useRef, useState } from "react";

export function ProblemSolutionSplit() {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.3 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div ref={sectionRef} className="min-h-screen flex items-center justify-center bg-muted/30 py-20 px-4">
      <div className="max-w-7xl w-full">
        <h2 className="text-4xl md:text-5xl font-light text-center mb-20 text-foreground">
          From chaos to clarity
        </h2>
        
        <div className="grid md:grid-cols-2 gap-12 md:gap-8">
          {/* Before - Chaos */}
          <div className={`transition-all duration-1000 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-12'}`}>
            <div className="bg-card rounded-2xl p-8 border border-border/50 h-96 relative overflow-hidden">
              <div className="absolute inset-0 flex flex-col gap-4 p-8">
                <div className="h-12 bg-destructive/20 rounded animate-pulse" style={{ animationDelay: '0s' }} />
                <div className="h-12 bg-warning/20 rounded animate-pulse" style={{ animationDelay: '0.3s' }} />
                <div className="h-12 bg-destructive/20 rounded animate-pulse" style={{ animationDelay: '0.6s' }} />
                <div className="h-12 bg-warning/20 rounded animate-pulse" style={{ animationDelay: '0.9s' }} />
                <div className="h-12 bg-destructive/20 rounded animate-pulse" style={{ animationDelay: '1.2s' }} />
              </div>
              <div className="absolute bottom-8 left-8 right-8">
                <p className="text-muted-foreground text-sm">
                  Multiple tools. Manual processes. Constant monitoring.
                </p>
              </div>
            </div>
          </div>

          {/* After - Clarity */}
          <div className={`transition-all duration-1000 delay-300 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-12'}`}>
            <div className="glass-card rounded-2xl p-8 border border-glass-border h-96 relative flex flex-col items-center justify-center">
              <div className="w-full max-w-md mx-auto mb-8">
                <div className="h-12 bg-newton-glass border border-newton-glass-border rounded-full flex items-center px-6">
                  <span className="text-muted-foreground text-sm">What needs to happen today?</span>
                </div>
              </div>
              
              <div className="flex gap-3 opacity-60">
                <div className="w-16 h-16 rounded-lg bg-newton-primary/10 border border-newton-primary/20 animate-breathing" />
                <div className="w-16 h-16 rounded-lg bg-newton-accent/10 border border-newton-accent/20 animate-breathing" style={{ animationDelay: '0.5s' }} />
                <div className="w-16 h-16 rounded-lg bg-success/10 border border-success/20 animate-breathing" style={{ animationDelay: '1s' }} />
              </div>
              
              <div className="absolute bottom-8 left-8 right-8">
                <p className="text-muted-foreground text-sm text-center">
                  One conversation. Everything automated.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
