import { useEffect, useRef, useState } from "react";

export function IntegrationConstellation() {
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

  const integrations = [
    { name: "Salesforce", x: "20%", y: "30%" },
    { name: "Slack", x: "80%", y: "25%" },
    { name: "QuickBooks", x: "15%", y: "70%" },
    { name: "HubSpot", x: "75%", y: "65%" },
    { name: "Stripe", x: "40%", y: "80%" },
    { name: "Gmail", x: "60%", y: "20%" },
  ];

  return (
    <div ref={sectionRef} className="min-h-screen flex items-center justify-center bg-muted/30 py-20 px-4">
      <div className="max-w-7xl w-full">
        <h2 className="text-4xl md:text-5xl font-light text-center mb-8 text-foreground">
          Integration as Invisibility
        </h2>
        <p className="text-xl text-muted-foreground font-light text-center mb-20 max-w-2xl mx-auto">
          PIVT connects to your existing systems, becoming the invisible layer that orchestrates everything
        </p>
        
        <div className="relative h-[600px] glass-card rounded-2xl border border-glass-border overflow-hidden">
          {/* Center - PIVT */}
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10">
            <div className="h-32 w-32 rounded-full bg-gradient-to-br from-newton-primary to-newton-accent flex items-center justify-center animate-breathing">
              <span className="text-white font-light text-2xl">PIVT</span>
            </div>
          </div>

          {/* Integration nodes */}
          {integrations.map((integration, index) => (
            <div
              key={integration.name}
              className={`absolute transform -translate-x-1/2 -translate-y-1/2 transition-all duration-1000 ${
                isVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
              }`}
              style={{ 
                left: integration.x, 
                top: integration.y,
                transitionDelay: `${index * 0.2}s`
              }}
            >
              <div className="h-20 w-20 rounded-full bg-card border-2 border-newton-accent/30 flex items-center justify-center hover:border-newton-accent transition-colors">
                <span className="text-xs text-muted-foreground text-center px-2">{integration.name}</span>
              </div>
              
              {/* Connection line */}
              <svg 
                className={`absolute top-1/2 left-1/2 overflow-visible pointer-events-none transition-opacity duration-1000 ${
                  isVisible ? 'opacity-100' : 'opacity-0'
                }`}
                style={{ transitionDelay: `${index * 0.2 + 0.5}s` }}
              >
                <line
                  x1="0"
                  y1="0"
                  x2={`calc(50vw - ${integration.x})`}
                  y2={`calc(50vh - ${integration.y})`}
                  stroke="hsl(var(--newton-accent))"
                  strokeWidth="1"
                  strokeOpacity="0.3"
                  strokeDasharray="4 4"
                >
                  <animate
                    attributeName="stroke-dashoffset"
                    from="8"
                    to="0"
                    dur="1s"
                    repeatCount="indefinite"
                  />
                </line>
              </svg>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
