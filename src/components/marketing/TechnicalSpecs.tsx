import { useEffect, useRef, useState } from "react";
import { Zap, Lock, Brain } from "lucide-react";

export function TechnicalSpecs() {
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

  const specs = [
    {
      icon: Zap,
      label: "Performance",
      value: "<100ms",
      description: "Response time",
    },
    {
      icon: Lock,
      label: "Security",
      value: "SOC 2",
      description: "Type II certified",
    },
    {
      icon: Brain,
      label: "Intelligence",
      value: "99.7%",
      description: "Accuracy rate",
    },
  ];

  return (
    <div ref={sectionRef} className="min-h-screen flex items-center justify-center bg-muted/30 py-20 px-4">
      <div className="max-w-7xl w-full">
        <h2 className="text-4xl md:text-5xl font-light text-center mb-20 text-foreground">
          Technical Truth
        </h2>
        
        <div className="grid md:grid-cols-3 gap-8">
          {specs.map((spec, index) => (
            <div
              key={spec.label}
              className={`glass-card rounded-2xl p-12 border border-glass-border text-center transition-all duration-1000 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'
              }`}
              style={{ transitionDelay: `${index * 0.2}s` }}
            >
              <div className="flex justify-center mb-6">
                <div className="h-16 w-16 rounded-full bg-newton-primary/10 border border-newton-primary/20 flex items-center justify-center">
                  <spec.icon className="h-8 w-8 text-newton-primary" />
                </div>
              </div>
              <h3 className="text-5xl font-light text-foreground mb-2">
                {spec.value}
              </h3>
              <p className="text-muted-foreground text-sm mb-1">{spec.description}</p>
              <p className="text-muted-foreground/60 text-xs uppercase tracking-wider">{spec.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
