import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface Connection {
  source_id: string;
  target_id: string;
  relationship_type: string;
}

interface EntityMiniGraphProps {
  connections: Connection[];
  entityId: string;
}

export function EntityMiniGraph({ connections, entityId }: EntityMiniGraphProps) {
  const size = 160;
  const center = size / 2;
  const nodeRadius = 8;
  const orbitRadius = 50;

  // Get unique connected entities
  const connectedEntities = new Set<string>();
  connections.forEach(c => {
    if (c.source_id !== entityId) connectedEntities.add(c.source_id);
    if (c.target_id !== entityId) connectedEntities.add(c.target_id);
  });

  const entities = Array.from(connectedEntities).slice(0, 6);
  const angleStep = (2 * Math.PI) / Math.max(entities.length, 1);

  const getNodePosition = (index: number) => {
    const angle = index * angleStep - Math.PI / 2;
    return {
      x: center + orbitRadius * Math.cos(angle),
      y: center + orbitRadius * Math.sin(angle),
    };
  };

  const relationshipColors: Record<string, string> = {
    recipient: "rgb(59, 130, 246)",
    document: "rgb(168, 85, 247)",
    payment: "rgb(16, 185, 129)",
    party: "rgb(245, 158, 11)",
    default: "rgb(148, 163, 184)",
  };

  return (
    <div className="relative flex items-center justify-center py-2">
      <svg width={size} height={size} className="overflow-visible">
        {/* Orbit circle */}
        <circle
          cx={center}
          cy={center}
          r={orbitRadius}
          fill="none"
          stroke="currentColor"
          strokeWidth="0.5"
          strokeDasharray="4 4"
          className="text-border/30"
        />

        {/* Connection lines */}
        {entities.map((_, index) => {
          const pos = getNodePosition(index);
          const relType = connections[index]?.relationship_type || "default";
          const color = relationshipColors[relType] || relationshipColors.default;
          
          return (
            <motion.line
              key={`line-${index}`}
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.4 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              x1={center}
              y1={center}
              x2={pos.x}
              y2={pos.y}
              stroke={color}
              strokeWidth={1.5}
            />
          );
        })}

        {/* Center node (main entity) */}
        <motion.circle
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", delay: 0.2 }}
          cx={center}
          cy={center}
          r={nodeRadius + 4}
          className="fill-newton-primary"
        />
        <motion.circle
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", delay: 0.25 }}
          cx={center}
          cy={center}
          r={nodeRadius + 2}
          className="fill-background"
        />
        <motion.circle
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", delay: 0.3 }}
          cx={center}
          cy={center}
          r={nodeRadius}
          className="fill-newton-primary"
        />

        {/* Connected nodes */}
        {entities.map((_, index) => {
          const pos = getNodePosition(index);
          const relType = connections[index]?.relationship_type || "default";
          const color = relationshipColors[relType] || relationshipColors.default;
          
          return (
            <motion.g key={`node-${index}`}>
              <motion.circle
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", delay: 0.3 + index * 0.08 }}
                cx={pos.x}
                cy={pos.y}
                r={nodeRadius}
                fill={color}
                className="drop-shadow-sm"
              />
              {/* Pulse effect */}
              <motion.circle
                initial={{ scale: 1, opacity: 0.5 }}
                animate={{ scale: 1.5, opacity: 0 }}
                transition={{ 
                  repeat: Infinity, 
                  duration: 2, 
                  delay: index * 0.3,
                  ease: "easeOut"
                }}
                cx={pos.x}
                cy={pos.y}
                r={nodeRadius}
                fill={color}
              />
            </motion.g>
          );
        })}
      </svg>

      {/* Connection count badge */}
      {connections.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="absolute bottom-0 left-1/2 -translate-x-1/2"
        >
          <span className="text-xs text-muted-foreground">
            {connections.length} connection{connections.length !== 1 ? 's' : ''}
          </span>
        </motion.div>
      )}
    </div>
  );
}
