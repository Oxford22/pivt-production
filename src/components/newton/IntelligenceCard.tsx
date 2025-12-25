import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { 
  AlertTriangle, 
  CheckCircle2, 
  TrendingUp, 
  Users, 
  FileText,
  DollarSign,
  Shield,
  Activity
} from "lucide-react";
import { RiskRadar } from "./RiskRadar";
import { EntityMiniGraph } from "./EntityMiniGraph";

interface IntelligenceCardProps {
  type: string;
  data: any;
  className?: string;
}

export function IntelligenceCard({ type, data, className }: IntelligenceCardProps) {
  const renderContent = () => {
    switch (type) {
      case "risk_assessment":
        return <RiskAssessmentView data={data} />;
      case "fraud_detection":
        return <FraudDetectionView data={data} />;
      case "deal_context":
        return <DealContextView data={data} />;
      case "platform_stats":
        return <PlatformStatsView data={data} />;
      case "cross_deal":
        return <CrossDealView data={data} />;
      case "connections":
        return <ConnectionsView data={data} />;
      default:
        return <GenericDataView data={data} />;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3 }}
      className={cn(
        "relative overflow-hidden rounded-3xl",
        "bg-gradient-to-br from-background/90 to-background/70",
        "backdrop-blur-2xl border border-border/30",
        "shadow-[0_8px_40px_rgba(0,0,0,0.08)]",
        "p-6",
        className
      )}
    >
      {/* Glass shine */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-1/2 -left-1/4 w-3/4 h-full bg-gradient-to-br from-white/5 to-transparent rotate-12" />
      </div>

      <div className="relative">
        {renderContent()}
      </div>
    </motion.div>
  );
}

function RiskAssessmentView({ data }: { data: any }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className={cn(
          "p-2 rounded-xl",
          data.riskLevel === "high" ? "bg-red-500/10" :
          data.riskLevel === "medium" ? "bg-amber-500/10" : "bg-emerald-500/10"
        )}>
          <Shield className={cn(
            "w-5 h-5",
            data.riskLevel === "high" ? "text-red-500" :
            data.riskLevel === "medium" ? "text-amber-500" : "text-emerald-500"
          )} />
        </div>
        <div>
          <h3 className="font-semibold text-foreground">Risk Assessment</h3>
          <p className="text-xs text-muted-foreground capitalize">{data.riskLevel} Risk Level</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <RiskRadar categories={data.categories} overallRisk={data.overallRisk} />
        
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-foreground">Risk Categories</h4>
          {Object.entries(data.categories).map(([key, value]) => (
            <div key={key} className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground capitalize">{key}</span>
              <div className="flex items-center gap-2">
                <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden">
                  <div 
                    className={cn(
                      "h-full rounded-full transition-all",
                      (value as number) >= 50 ? "bg-red-500" :
                      (value as number) >= 25 ? "bg-amber-500" : "bg-emerald-500"
                    )}
                    style={{ width: `${value}%` }}
                  />
                </div>
                <span className="text-xs font-medium w-8">{value as number}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {data.recommendations?.length > 0 && (
        <div className="space-y-2 pt-4 border-t border-border/30">
          <h4 className="text-sm font-medium text-foreground">Recommendations</h4>
          <ul className="space-y-1">
            {data.recommendations.slice(0, 3).map((rec: string, i: number) => (
              <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                <CheckCircle2 className="w-3 h-3 mt-0.5 text-primary flex-shrink-0" />
                {rec}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function FraudDetectionView({ data }: { data: any }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={cn(
            "p-2 rounded-xl",
            data.riskLevel === "high" ? "bg-red-500/10" : "bg-emerald-500/10"
          )}>
            <Activity className={cn(
              "w-5 h-5",
              data.riskLevel === "high" ? "text-red-500" : "text-emerald-500"
            )} />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Fraud Detection</h3>
            <p className="text-xs text-muted-foreground">{data.alerts?.length || 0} alerts found</p>
          </div>
        </div>
        <div className={cn(
          "text-2xl font-bold",
          data.riskScore >= 50 ? "text-red-500" :
          data.riskScore >= 25 ? "text-amber-500" : "text-emerald-500"
        )}>
          {data.riskScore}
        </div>
      </div>

      {data.alerts?.length > 0 && (
        <div className="space-y-2">
          {data.alerts.slice(0, 3).map((alert: any, i: number) => (
            <div 
              key={i} 
              className={cn(
                "p-3 rounded-xl border",
                alert.severity === "high" ? "bg-red-500/5 border-red-500/20" :
                alert.severity === "medium" ? "bg-amber-500/5 border-amber-500/20" :
                "bg-blue-500/5 border-blue-500/20"
              )}
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className={cn(
                  "w-4 h-4 mt-0.5 flex-shrink-0",
                  alert.severity === "high" ? "text-red-500" :
                  alert.severity === "medium" ? "text-amber-500" : "text-blue-500"
                )} />
                <div>
                  <p className="text-sm font-medium text-foreground">{alert.type.replace(/_/g, " ")}</p>
                  <p className="text-xs text-muted-foreground">{alert.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DealContextView({ data }: { data: any }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl bg-primary/10">
          <FileText className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold text-foreground">{data.deal?.name || "Deal Context"}</h3>
          <p className="text-xs text-muted-foreground capitalize">{data.deal?.status}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatTile 
          label="Recipients" 
          value={data.summary?.totalRecipients || 0} 
          icon={<Users className="w-4 h-4" />}
        />
        <StatTile 
          label="Documents" 
          value={data.summary?.totalDocuments || 0}
          icon={<FileText className="w-4 h-4" />}
        />
        <StatTile 
          label="Pending Issues" 
          value={data.summary?.pendingDiscrepancies || 0}
          icon={<AlertTriangle className="w-4 h-4" />}
          variant={data.summary?.pendingDiscrepancies > 0 ? "warning" : "default"}
        />
        <StatTile 
          label="Total Value" 
          value={`$${((data.deal?.total_consideration || 0) / 1e6).toFixed(1)}M`}
          icon={<DollarSign className="w-4 h-4" />}
        />
      </div>
    </div>
  );
}

function PlatformStatsView({ data }: { data: any }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl bg-newton-primary/10">
          <TrendingUp className="w-5 h-5 text-newton-primary" />
        </div>
        <div>
          <h3 className="font-semibold text-foreground">Platform Statistics</h3>
          <p className="text-xs text-muted-foreground">Real-time overview</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatTile 
          label="Total Deals" 
          value={data.deals?.total || 0}
          icon={<FileText className="w-4 h-4" />}
        />
        <StatTile 
          label="Recipients" 
          value={data.recipients?.total || 0}
          icon={<Users className="w-4 h-4" />}
        />
        <StatTile 
          label="Capital Verified" 
          value={`$${((data.deals?.totalValue || 0) / 1e6).toFixed(1)}M`}
          icon={<DollarSign className="w-4 h-4" />}
        />
        <StatTile 
          label="Pending Issues" 
          value={data.discrepancies?.pending || 0}
          icon={<AlertTriangle className="w-4 h-4" />}
          variant={data.discrepancies?.pending > 0 ? "warning" : "default"}
        />
      </div>
    </div>
  );
}

function CrossDealView({ data }: { data: any }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl bg-violet-500/10">
          <Users className="w-5 h-5 text-violet-500" />
        </div>
        <div>
          <h3 className="font-semibold text-foreground">Cross-Deal Analysis</h3>
          <p className="text-xs text-muted-foreground">{data.totalCrossDeal} recipients across multiple deals</p>
        </div>
      </div>

      {data.crossDealRecipients?.slice(0, 3).map((r: any, i: number) => (
        <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-muted/30">
          <div>
            <p className="text-sm font-medium text-foreground">{r.name}</p>
            <p className="text-xs text-muted-foreground">{r.dealCount} deals</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-foreground">
              ${(r.totalAmount / 1e6).toFixed(2)}M
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

function ConnectionsView({ data }: { data: any }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl bg-cyan-500/10">
          <Activity className="w-5 h-5 text-cyan-500" />
        </div>
        <div>
          <h3 className="font-semibold text-foreground">Entity Connections</h3>
          <p className="text-xs text-muted-foreground">{data.connectionCount} relationships found</p>
        </div>
      </div>

      <EntityMiniGraph connections={data.connections} entityId={data.entityId} />
    </div>
  );
}

function GenericDataView({ data }: { data: any }) {
  return (
    <div className="space-y-2">
      <pre className="text-xs text-muted-foreground overflow-auto max-h-48 p-3 rounded-xl bg-muted/30">
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
}

function StatTile({ 
  label, 
  value, 
  icon,
  variant = "default"
}: { 
  label: string; 
  value: string | number;
  icon: React.ReactNode;
  variant?: "default" | "warning" | "success";
}) {
  return (
    <div className={cn(
      "p-3 rounded-xl",
      "bg-gradient-to-br from-muted/50 to-muted/30",
      "border border-border/20"
    )}>
      <div className={cn(
        "mb-1",
        variant === "warning" ? "text-amber-500" :
        variant === "success" ? "text-emerald-500" : "text-muted-foreground"
      )}>
        {icon}
      </div>
      <p className="text-lg font-semibold text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
