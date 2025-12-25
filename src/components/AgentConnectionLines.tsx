import { useEffect, useState, useRef } from "react";
import { Agent } from "@/hooks/useNewtonAgents";

interface AgentConnectionLinesProps {
  agents: Agent[];
  containerRef: React.RefObject<HTMLDivElement>;
}

interface Connection {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isActive: boolean;
}

export function AgentConnectionLines({ agents, containerRef }: AgentConnectionLinesProps) {
  const [connections, setConnections] = useState<Connection[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const updateConnections = () => {
      if (!containerRef.current) return;

      const container = containerRef.current;
      const cards = container.querySelectorAll('[data-agent-id]');
      const activeAgents = agents.filter(a => a.status === 'active');
      
      if (activeAgents.length < 2) {
        setConnections([]);
        return;
      }

      const newConnections: Connection[] = [];
      const containerRect = container.getBoundingClientRect();

      // Get positions of active agent cards
      const activeCards: { id: string; rect: DOMRect }[] = [];
      cards.forEach((card) => {
        const agentId = card.getAttribute('data-agent-id');
        const agent = activeAgents.find(a => a.id === agentId);
        if (agent) {
          activeCards.push({
            id: agent.id,
            rect: card.getBoundingClientRect(),
          });
        }
      });

      // Connect each active agent to the next one
      for (let i = 0; i < activeCards.length - 1; i++) {
        const card1 = activeCards[i];
        const card2 = activeCards[i + 1];

        const x1 = card1.rect.left + card1.rect.width / 2 - containerRect.left;
        const y1 = card1.rect.top + card1.rect.height / 2 - containerRect.top;
        const x2 = card2.rect.left + card2.rect.width / 2 - containerRect.left;
        const y2 = card2.rect.top + card2.rect.height / 2 - containerRect.top;

        newConnections.push({
          id: `${card1.id}-${card2.id}`,
          x1,
          y1,
          x2,
          y2,
          isActive: true,
        });
      }

      // Connect last to first to create a network effect
      if (activeCards.length > 2) {
        const first = activeCards[0];
        const last = activeCards[activeCards.length - 1];

        const x1 = last.rect.left + last.rect.width / 2 - containerRect.left;
        const y1 = last.rect.top + last.rect.height / 2 - containerRect.top;
        const x2 = first.rect.left + first.rect.width / 2 - containerRect.left;
        const y2 = first.rect.top + first.rect.height / 2 - containerRect.top;

        newConnections.push({
          id: `${last.id}-${first.id}`,
          x1,
          y1,
          x2,
          y2,
          isActive: true,
        });
      }

      setConnections(newConnections);
    };

    updateConnections();

    // Update on resize
    window.addEventListener('resize', updateConnections);
    
    // Update after animations complete
    const timeout = setTimeout(updateConnections, 500);

    return () => {
      window.removeEventListener('resize', updateConnections);
      clearTimeout(timeout);
    };
  }, [agents, containerRef]);

  if (connections.length === 0) return null;

  return (
    <svg
      ref={svgRef}
      className="absolute inset-0 pointer-events-none z-0"
      style={{ width: '100%', height: '100%' }}
    >
      <defs>
        <linearGradient id="connectionGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgb(16, 185, 129)" stopOpacity="0.3" />
          <stop offset="50%" stopColor="rgb(6, 182, 212)" stopOpacity="0.5" />
          <stop offset="100%" stopColor="rgb(16, 185, 129)" stopOpacity="0.3" />
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="3" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      
      {connections.map((conn) => (
        <g key={conn.id}>
          {/* Background glow line */}
          <line
            x1={conn.x1}
            y1={conn.y1}
            x2={conn.x2}
            y2={conn.y2}
            stroke="rgba(16, 185, 129, 0.15)"
            strokeWidth="4"
            filter="url(#glow)"
          />
          
          {/* Main connection line */}
          <line
            x1={conn.x1}
            y1={conn.y1}
            x2={conn.x2}
            y2={conn.y2}
            stroke="url(#connectionGradient)"
            strokeWidth="1.5"
            strokeDasharray="8 4"
            className="animate-connection-flow"
          />
          
          {/* Pulsing dot along the line */}
          <circle
            r="3"
            fill="rgb(16, 185, 129)"
            filter="url(#glow)"
            className="animate-connection-pulse"
          >
            <animateMotion
              dur="3s"
              repeatCount="indefinite"
              path={`M${conn.x1},${conn.y1} L${conn.x2},${conn.y2}`}
            />
          </circle>
        </g>
      ))}
    </svg>
  );
}