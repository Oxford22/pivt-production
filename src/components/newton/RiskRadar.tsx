import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface RiskRadarProps {
  categories: {
    fraud: number;
    compliance: number;
    operational: number;
    financial: number;
  };
  overallRisk: number;
}

export function RiskRadar({ categories, overallRisk }: RiskRadarProps) {
  const size = 140;
  const center = size / 2;
  const maxRadius = (size - 40) / 2;

  const categoryAngles = {
    fraud: -90,
    compliance: 0,
    operational: 90,
    financial: 180,
  };

  const polarToCartesian = (angle: number, radius: number) => {
    const rad = (angle * Math.PI) / 180;
    return {
      x: center + radius * Math.cos(rad),
      y: center + radius * Math.sin(rad),
    };
  };

  const getPoints = () => {
    return Object.entries(categories).map(([key, value]) => {
      const angle = categoryAngles[key as keyof typeof categoryAngles];
      const radius = (value / 100) * maxRadius;
      return polarToCartesian(angle, radius);
    });
  };

  const points = getPoints();
  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';

  const riskColor = overallRisk >= 50 ? "rgb(239, 68, 68)" : 
                    overallRisk >= 25 ? "rgb(245, 158, 11)" : 
                    "rgb(16, 185, 129)";

  return (
    <div className="relative flex items-center justify-center">
      <svg width={size} height={size} className="overflow-visible">
        {/* Background circles */}
        {[25, 50, 75, 100].map((level) => (
          <circle
            key={level}
            cx={center}
            cy={center}
            r={(level / 100) * maxRadius}
            fill="none"
            stroke="currentColor"
            strokeWidth="0.5"
            className="text-border/30"
          />
        ))}

        {/* Axis lines */}
        {Object.values(categoryAngles).map((angle, i) => {
          const end = polarToCartesian(angle, maxRadius);
          return (
            <line
              key={i}
              x1={center}
              y1={center}
              x2={end.x}
              y2={end.y}
              stroke="currentColor"
              strokeWidth="0.5"
              className="text-border/40"
            />
          );
        })}

        {/* Risk area */}
        <motion.path
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          d={pathD}
          fill={riskColor}
          fillOpacity={0.2}
          stroke={riskColor}
          strokeWidth={2}
        />

        {/* Data points */}
        {points.map((p, i) => (
          <motion.circle
            key={i}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3 + i * 0.1 }}
            cx={p.x}
            cy={p.y}
            r={4}
            fill={riskColor}
            className="drop-shadow-lg"
          />
        ))}

        {/* Center score */}
        <motion.circle
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.5, type: "spring" }}
          cx={center}
          cy={center}
          r={20}
          fill="currentColor"
          className="text-background"
        />
        <motion.circle
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.5, type: "spring" }}
          cx={center}
          cy={center}
          r={18}
          fill={riskColor}
          fillOpacity={0.1}
          stroke={riskColor}
          strokeWidth={2}
        />
      </svg>

      {/* Center score text */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="absolute inset-0 flex items-center justify-center"
      >
        <span 
          className="text-lg font-bold"
          style={{ color: riskColor }}
        >
          {overallRisk}
        </span>
      </motion.div>

      {/* Labels */}
      {Object.entries(categoryAngles).map(([key, angle]) => {
        const labelPos = polarToCartesian(angle, maxRadius + 16);
        return (
          <div
            key={key}
            className="absolute text-[10px] text-muted-foreground capitalize whitespace-nowrap"
            style={{
              left: labelPos.x,
              top: labelPos.y,
              transform: 'translate(-50%, -50%)',
            }}
          >
            {key}
          </div>
        );
      })}
    </div>
  );
}
