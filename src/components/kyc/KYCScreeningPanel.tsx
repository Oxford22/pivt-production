import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { 
  CheckCircle2, 
  AlertTriangle, 
  RefreshCw,
  Shield,
  User,
  Newspaper,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { format } from "date-fns";

interface ScreeningResult {
  type: "sanctions" | "pep" | "adverse_media";
  status: "clear" | "possible_match" | "match";
  runAt: string;
  matches?: Array<{
    id: string;
    name: string;
    matchScore: number;
    list: string;
    details: string;
  }>;
  reviewedBy?: string;
  reviewedAt?: string;
  dismissalReason?: string;
}

const mockScreenings: ScreeningResult[] = [
  {
    type: "sanctions",
    status: "clear",
    runAt: "2024-01-15T09:00:00Z",
    reviewedBy: "System",
    reviewedAt: "2024-01-15T09:00:00Z",
  },
  {
    type: "pep",
    status: "possible_match",
    runAt: "2024-01-15T09:00:00Z",
    matches: [
      {
        id: "1",
        name: "John A. Smith",
        matchScore: 78,
        list: "US PEP Database",
        details: "Former state senator, California (2010-2018)",
      },
    ],
  },
  {
    type: "adverse_media",
    status: "clear",
    runAt: "2024-01-15T09:00:00Z",
    reviewedBy: "System",
    reviewedAt: "2024-01-15T09:00:00Z",
  },
];

interface KYCScreeningPanelProps {
  recipientId: string;
  recipientName: string;
}

const screeningConfig = {
  sanctions: { icon: Shield, label: "Sanctions Check", description: "OFAC SDN List" },
  pep: { icon: User, label: "PEP Screening", description: "Politically Exposed Persons" },
  adverse_media: { icon: Newspaper, label: "Adverse Media", description: "News & Media Check" },
};

const statusConfig = {
  clear: { color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20", label: "Clear" },
  possible_match: { color: "bg-amber-500/10 text-amber-500 border-amber-500/20", label: "Possible Match" },
  match: { color: "bg-destructive/10 text-destructive border-destructive/20", label: "Match" },
};

export function KYCScreeningPanel({ recipientId, recipientName }: KYCScreeningPanelProps) {
  const [screenings, setScreenings] = useState<ScreeningResult[]>(mockScreenings);
  const [expandedMatch, setExpandedMatch] = useState<string | null>(null);
  const [dismissalReason, setDismissalReason] = useState("");

  const handleDismiss = (screeningType: string, matchId: string) => {
    setScreenings((prev) =>
      prev.map((s) => {
        if (s.type === screeningType) {
          return {
            ...s,
            status: "clear" as const,
            reviewedBy: "Current User",
            reviewedAt: new Date().toISOString(),
            dismissalReason: dismissalReason,
          };
        }
        return s;
      })
    );
    setDismissalReason("");
    setExpandedMatch(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-foreground">Screening Results</h3>
          <p className="text-sm text-muted-foreground">
            Sanctions, PEP, and adverse media checks
          </p>
        </div>
        <Button variant="outline" size="sm" className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Re-run All
        </Button>
      </div>

      <div className="space-y-3">
        {screenings.map((screening) => {
          const config = screeningConfig[screening.type];
          const Icon = config.icon;

          return (
            <Card key={screening.type} className="p-4 bg-card border-border">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-muted">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">{config.label}</span>
                      <Badge variant="outline" className={statusConfig[screening.status].color}>
                        {screening.status === "clear" && <CheckCircle2 className="h-3 w-3 mr-1" />}
                        {screening.status !== "clear" && <AlertTriangle className="h-3 w-3 mr-1" />}
                        {statusConfig[screening.status].label}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{config.description}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Run: {format(new Date(screening.runAt), "MMM d 'at' h:mm a")}
                      {screening.reviewedBy && (
                        <> • Reviewed by {screening.reviewedBy}</>
                      )}
                    </p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" className="gap-1">
                  <RefreshCw className="h-3.5 w-3.5" />
                  Re-run
                </Button>
              </div>

              {/* Match Candidates */}
              {screening.matches && screening.matches.length > 0 && (
                <div className="mt-4 pt-4 border-t border-border space-y-3">
                  <p className="text-sm font-medium text-foreground">
                    Potential Matches ({screening.matches.length})
                  </p>
                  {screening.matches.map((match) => (
                    <Card key={match.id} className="p-3 bg-muted/50 border-amber-500/20">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-foreground">{match.name}</span>
                            <Badge variant="outline" className="text-xs">
                              {match.matchScore}% match
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{match.list}</p>
                          <p className="text-xs text-muted-foreground mt-1">{match.details}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setExpandedMatch(expandedMatch === match.id ? null : match.id)}
                        >
                          {expandedMatch === match.id ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </Button>
                      </div>

                      {expandedMatch === match.id && (
                        <div className="mt-3 pt-3 border-t border-border space-y-3">
                          <div>
                            <p className="text-sm font-medium text-foreground mb-1">Dismissal Reason</p>
                            <Textarea
                              placeholder="Explain why this is a false positive..."
                              value={dismissalReason}
                              onChange={(e) => setDismissalReason(e.target.value)}
                              className="text-sm"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDismiss(screening.type, match.id)}
                              disabled={!dismissalReason}
                            >
                              Dismiss as False Positive
                            </Button>
                            <Button variant="destructive" size="sm">
                              Escalate
                            </Button>
                          </div>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              )}

              {/* Dismissal Note */}
              {screening.dismissalReason && (
                <div className="mt-3 pt-3 border-t border-border">
                  <p className="text-xs text-muted-foreground">
                    <span className="font-medium">Dismissal reason:</span> {screening.dismissalReason}
                  </p>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}