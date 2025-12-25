import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Wallet, Shield, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import type { DemoScenario } from '@/data/demoTypes';
import { cn } from '@/lib/utils';

const categoryConfig = {
  fraud: { icon: Shield, color: 'text-red-500', bg: 'bg-red-500/10' },
  capital: { icon: Wallet, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  compliance: { icon: AlertTriangle, color: 'text-purple-500', bg: 'bg-purple-500/10' },
};

interface ScenarioCardProps {
  scenario: DemoScenario;
}

export function ScenarioCard({ scenario }: ScenarioCardProps) {
  const navigate = useNavigate();
  const config = categoryConfig[scenario.category];
  const Icon = config.icon;

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => navigate(scenario.path)}
      className={cn(
        'w-full p-3 rounded-lg border border-border bg-card text-left',
        'hover:border-accent transition-colors group'
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn('h-8 w-8 rounded-lg flex items-center justify-center', config.bg)}>
          <Icon className={cn('h-4 w-4', config.color)} />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-sm text-foreground group-hover:text-accent-foreground">
            {scenario.name}
          </h4>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">
            {scenario.description}
          </p>
        </div>
        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
      </div>
    </motion.button>
  );
}

interface ScenarioQuickAccessProps {
  scenarios: DemoScenario[];
}

export function ScenarioQuickAccess({ scenarios }: ScenarioQuickAccessProps) {
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">
        Demo Scenarios
      </h3>
      <div className="space-y-1.5">
        {scenarios.map(scenario => (
          <ScenarioCard key={scenario.id} scenario={scenario} />
        ))}
      </div>
    </div>
  );
}
