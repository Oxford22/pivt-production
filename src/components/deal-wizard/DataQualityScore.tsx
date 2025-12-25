import { motion } from "framer-motion";
import { 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  ChevronDown,
  ChevronRight,
  Shield,
  FileWarning,
  Clock,
  Users,
  DollarSign,
  Building2
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Collapsible, 
  CollapsibleContent, 
  CollapsibleTrigger 
} from "@/components/ui/collapsible";
import { DataQualityResult, CategoryScore, FieldScore } from "@/hooks/useDataQualityScore";

interface DataQualityScoreProps {
  qualityResult: DataQualityResult;
  showDetails?: boolean;
  compact?: boolean;
}

const CATEGORY_ICONS: Record<string, typeof Shield> = {
  deal: Building2,
  recipient: Users,
  financial: DollarSign,
  party: Users,
  timeline: Clock,
  conditions: FileWarning,
};

const ImportanceBadge = ({ importance }: { importance: 'critical' | 'important' | 'optional' }) => {
  const config = {
    critical: { label: 'Critical', className: 'bg-destructive/20 text-destructive border-destructive/30' },
    important: { label: 'Important', className: 'bg-warning/20 text-warning border-warning/30' },
    optional: { label: 'Optional', className: 'bg-muted text-muted-foreground border-border' },
  };
  
  return (
    <Badge variant="outline" className={cn("text-xs font-normal", config[importance].className)}>
      {config[importance].label}
    </Badge>
  );
};

const CategorySection = ({ category }: { category: CategoryScore }) => {
  const [isOpen, setIsOpen] = useState(false);
  const Icon = CATEGORY_ICONS[category.category] || Shield;
  const hasMissing = category.criticalMissing > 0 || category.importantMissing > 0;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <Button 
          variant="ghost" 
          className="w-full justify-between h-auto py-3 px-4 hover:bg-muted/50"
        >
          <div className="flex items-center gap-3">
            <div className={cn(
              "h-8 w-8 rounded-lg flex items-center justify-center",
              category.percentage >= 80 ? "bg-success/20" : 
              category.percentage >= 60 ? "bg-warning/20" : "bg-destructive/20"
            )}>
              <Icon className={cn(
                "h-4 w-4",
                category.percentage >= 80 ? "text-success" : 
                category.percentage >= 60 ? "text-warning" : "text-destructive"
              )} />
            </div>
            <div className="text-left">
              <p className="font-medium text-foreground">{category.label}</p>
              <p className="text-xs text-muted-foreground">
                {category.percentage}% complete
                {hasMissing && (
                  <span className="text-warning ml-2">
                    • {category.criticalMissing + category.importantMissing} missing
                  </span>
                )}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="w-24">
              <Progress 
                value={category.percentage} 
                className="h-2"
              />
            </div>
            {isOpen ? (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            )}
          </div>
        </Button>
      </CollapsibleTrigger>
      
      <CollapsibleContent>
        <div className="px-4 pb-3 space-y-2">
          {category.fields.filter(f => f.status === 'missing').map((field, idx) => (
            <div 
              key={idx}
              className="flex items-center justify-between py-2 px-3 bg-muted/30 rounded-lg"
            >
              <div className="flex items-center gap-2">
                <XCircle className="h-4 w-4 text-destructive" />
                <span className="text-sm text-foreground">{field.label}</span>
              </div>
              <ImportanceBadge importance={field.importance} />
            </div>
          ))}
          {category.fields.filter(f => f.status === 'missing').length === 0 && (
            <div className="flex items-center gap-2 py-2 px-3 text-success">
              <CheckCircle2 className="h-4 w-4" />
              <span className="text-sm">All fields complete</span>
            </div>
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
};

export const DataQualityScore = ({ 
  qualityResult, 
  showDetails = true,
  compact = false 
}: DataQualityScoreProps) => {
  const { 
    overallPercentage, 
    grade, 
    gradeColor, 
    categories,
    criticalMissing,
    importantMissing,
    isApprovalReady,
    blockers
  } = qualityResult;

  if (compact) {
    return (
      <div className="flex items-center gap-3">
        <div className={cn(
          "h-10 w-10 rounded-xl flex items-center justify-center text-lg font-bold",
          isApprovalReady ? "bg-success/20 text-success" : "bg-warning/20 text-warning"
        )}>
          {grade}
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">
            Data Quality: {overallPercentage}%
          </p>
          <p className="text-xs text-muted-foreground">
            {isApprovalReady ? "Ready for approval" : `${blockers.length} blocker(s)`}
          </p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-border/50 rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="p-5 border-b border-border/50">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={cn(
              "h-14 w-14 rounded-2xl flex items-center justify-center text-2xl font-bold",
              isApprovalReady 
                ? "bg-success/20 text-success border border-success/30" 
                : overallPercentage >= 60 
                  ? "bg-warning/20 text-warning border border-warning/30"
                  : "bg-destructive/20 text-destructive border border-destructive/30"
            )}>
              {grade}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">
                Data Quality Score
              </h3>
              <p className="text-sm text-muted-foreground">
                Extraction completeness analysis
              </p>
            </div>
          </div>
          
          <div className="text-right">
            <p className={cn("text-3xl font-bold", gradeColor)}>
              {overallPercentage}%
            </p>
            <p className="text-sm text-muted-foreground">
              Complete
            </p>
          </div>
        </div>
        
        <Progress 
          value={overallPercentage} 
          className="h-3"
        />
      </div>

      {/* Approval Status */}
      <div className={cn(
        "px-5 py-3 flex items-center gap-3",
        isApprovalReady ? "bg-success/10" : "bg-warning/10"
      )}>
        {isApprovalReady ? (
          <>
            <CheckCircle2 className="h-5 w-5 text-success" />
            <span className="text-sm font-medium text-success">
              Ready for approval - all critical data captured
            </span>
          </>
        ) : (
          <>
            <AlertTriangle className="h-5 w-5 text-warning" />
            <span className="text-sm font-medium text-warning">
              {blockers.length} issue(s) blocking approval
            </span>
          </>
        )}
      </div>

      {/* Blockers */}
      {!isApprovalReady && blockers.length > 0 && (
        <div className="px-5 py-3 border-b border-border/50 space-y-2">
          {blockers.map((blocker, idx) => (
            <div key={idx} className="flex items-start gap-2 text-sm">
              <XCircle className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
              <span className="text-foreground">{blocker}</span>
            </div>
          ))}
        </div>
      )}

      {/* Category Breakdown */}
      {showDetails && (
        <div className="divide-y divide-border/50">
          {categories.map((category) => (
            <CategorySection key={category.category} category={category} />
          ))}
        </div>
      )}

      {/* Summary Footer */}
      <div className="p-4 bg-muted/30 border-t border-border/50">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-4">
            {criticalMissing.length > 0 && (
              <div className="flex items-center gap-1.5 text-destructive">
                <XCircle className="h-4 w-4" />
                <span>{criticalMissing.length} critical missing</span>
              </div>
            )}
            {importantMissing.length > 0 && (
              <div className="flex items-center gap-1.5 text-warning">
                <AlertTriangle className="h-4 w-4" />
                <span>{importantMissing.length} important missing</span>
              </div>
            )}
            {criticalMissing.length === 0 && importantMissing.length === 0 && (
              <div className="flex items-center gap-1.5 text-success">
                <CheckCircle2 className="h-4 w-4" />
                <span>All key fields captured</span>
              </div>
            )}
          </div>
          
          <span className="text-muted-foreground">
            {categories.reduce((sum, c) => sum + c.fields.filter(f => f.status === 'complete').length, 0)} fields extracted
          </span>
        </div>
      </div>
    </motion.div>
  );
};