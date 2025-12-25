import { Card } from "@/components/ui/card";
import { 
  Send, 
  Upload, 
  CheckCircle2, 
  AlertTriangle, 
  Eye,
  RefreshCw,
  User,
  Shield,
  FileText,
  Building2,
  Sparkles
} from "lucide-react";
import { format } from "date-fns";

interface AuditEvent {
  id: string;
  type: 
    | "invite_sent" 
    | "document_uploaded" 
    | "document_approved" 
    | "document_rejected"
    | "screening_run"
    | "screening_clear"
    | "screening_match"
    | "match_dismissed"
    | "bank_added"
    | "bank_verified"
    | "status_changed"
    | "ai_extraction";
  description: string;
  actor: string;
  timestamp: string;
  metadata?: Record<string, string>;
}

const mockAuditEvents: AuditEvent[] = [
  {
    id: "1",
    type: "screening_clear",
    description: "Sanctions screening: Clear",
    actor: "System",
    timestamp: "2024-01-15T10:30:00Z",
  },
  {
    id: "2",
    type: "ai_extraction",
    description: "AI extracted data from passport",
    actor: "AI System",
    timestamp: "2024-01-15T10:28:00Z",
    metadata: {
      confidence: "95%",
      fields: "Name, DOB, Document Number",
    },
  },
  {
    id: "3",
    type: "document_approved",
    description: "Passport approved",
    actor: "Emily Zhang",
    timestamp: "2024-01-15T10:25:00Z",
  },
  {
    id: "4",
    type: "document_uploaded",
    description: "passport_john_smith.pdf uploaded",
    actor: "John Smith (via portal)",
    timestamp: "2024-01-15T10:20:00Z",
  },
  {
    id: "5",
    type: "screening_run",
    description: "Initial screening run",
    actor: "System",
    timestamp: "2024-01-14T15:45:00Z",
  },
  {
    id: "6",
    type: "bank_verified",
    description: "Bank account verified via micro-deposit",
    actor: "System",
    timestamp: "2024-01-14T14:30:00Z",
  },
  {
    id: "7",
    type: "bank_added",
    description: "Bank details submitted: Chase Bank ****4567",
    actor: "John Smith (via portal)",
    timestamp: "2024-01-12T09:15:00Z",
  },
  {
    id: "8",
    type: "invite_sent",
    description: "KYC invite email sent",
    actor: "Michael Chen",
    timestamp: "2024-01-10T11:00:00Z",
  },
];

const eventConfig: Record<AuditEvent["type"], { icon: typeof Send; color: string }> = {
  invite_sent: { icon: Send, color: "text-blue-500 bg-blue-500/10" },
  document_uploaded: { icon: Upload, color: "text-purple-500 bg-purple-500/10" },
  document_approved: { icon: CheckCircle2, color: "text-emerald-500 bg-emerald-500/10" },
  document_rejected: { icon: AlertTriangle, color: "text-destructive bg-destructive/10" },
  screening_run: { icon: RefreshCw, color: "text-blue-500 bg-blue-500/10" },
  screening_clear: { icon: Shield, color: "text-emerald-500 bg-emerald-500/10" },
  screening_match: { icon: AlertTriangle, color: "text-amber-500 bg-amber-500/10" },
  match_dismissed: { icon: Eye, color: "text-muted-foreground bg-muted" },
  bank_added: { icon: Building2, color: "text-blue-500 bg-blue-500/10" },
  bank_verified: { icon: CheckCircle2, color: "text-emerald-500 bg-emerald-500/10" },
  status_changed: { icon: User, color: "text-muted-foreground bg-muted" },
  ai_extraction: { icon: Sparkles, color: "text-purple-500 bg-purple-500/10" },
};

interface KYCAuditTimelineProps {
  recipientId: string;
}

export function KYCAuditTimeline({ recipientId }: KYCAuditTimelineProps) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-semibold text-foreground">Audit Log</h3>
        <p className="text-sm text-muted-foreground">
          Complete history of KYC activities
        </p>
      </div>

      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-[19px] top-0 bottom-0 w-px bg-border" />

        <div className="space-y-4">
          {mockAuditEvents.map((event, index) => {
            const config = eventConfig[event.type];
            const Icon = config.icon;

            return (
              <div key={event.id} className="relative flex gap-4">
                {/* Icon */}
                <div className={`relative z-10 p-2 rounded-full ${config.color}`}>
                  <Icon className="h-4 w-4" />
                </div>

                {/* Content */}
                <div className="flex-1 pb-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-foreground font-medium text-sm">
                        {event.description}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        by {event.actor}
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground whitespace-nowrap">
                      {format(new Date(event.timestamp), "MMM d 'at' h:mm a")}
                    </p>
                  </div>

                  {event.metadata && (
                    <Card className="mt-2 p-2 bg-muted/50 border-border">
                      {Object.entries(event.metadata).map(([key, value]) => (
                        <p key={key} className="text-xs text-muted-foreground">
                          <span className="capitalize">{key}:</span> {value}
                        </p>
                      ))}
                    </Card>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}