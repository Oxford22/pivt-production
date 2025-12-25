import { useMemo } from "react";

interface Particle {
  id: number;
  size: number;
  x: number;
  y: number;
  duration: number;
  delay: number;
  opacity: number;
}

export function ParticleBackground() {
  const particles = useMemo<Particle[]>(() => {
    return Array.from({ length: 50 }, (_, i) => ({
      id: i,
      size: Math.random() * 3 + 1,
      x: Math.random() * 100,
      y: Math.random() * 100,
      duration: Math.random() * 20 + 15,
      delay: Math.random() * 10,
      opacity: Math.random() * 0.5 + 0.1,
    }));
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((particle) => (
        <div
          key={particle.id}
          className="absolute rounded-full bg-emerald-400 animate-particle-float"
          style={{
            width: `${particle.size}px`,
            height: `${particle.size}px`,
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            opacity: particle.opacity,
            animationDuration: `${particle.duration}s`,
            animationDelay: `${particle.delay}s`,
            boxShadow: `0 0 ${particle.size * 2}px rgba(16, 185, 129, 0.3)`,
          }}
        />
      ))}
      
      {/* Larger glowing orbs */}
      <div 
        className="absolute w-64 h-64 rounded-full animate-particle-drift"
        style={{
          background: 'radial-gradient(circle, rgba(16, 185, 129, 0.08) 0%, transparent 70%)',
          left: '10%',
          top: '20%',
          animationDuration: '30s',
        }}
      />
      <div 
        className="absolute w-96 h-96 rounded-full animate-particle-drift"
        style={{
          background: 'radial-gradient(circle, rgba(6, 182, 212, 0.06) 0%, transparent 70%)',
          right: '5%',
          bottom: '10%',
          animationDuration: '40s',
          animationDelay: '5s',
        }}
      />
      <div 
        className="absolute w-48 h-48 rounded-full animate-particle-drift"
        style={{
          background: 'radial-gradient(circle, rgba(16, 185, 129, 0.05) 0%, transparent 70%)',
          left: '50%',
          top: '60%',
          animationDuration: '25s',
          animationDelay: '10s',
        }}
      />
    </div>
  );
}