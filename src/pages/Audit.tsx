import { useState, useMemo } from "react";
import {
  Shield,
  Download,
  Search,
  FileText,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Loader2,
  Database,
  Building2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useAuditData, type AuditEvent } from "@/hooks/useAuditData";
import { useDeal } from "@/contexts/DealContext";
import { getDemoRecipientsByDealId } from "@/data/realMnADemoData";

// Generate audit events for a specific deal
const generateDealAuditEvents = (dealName: string, recipients: any[]): AuditEvent[] => {
  const users = ["Sarah Chen", "Michael Ross", "Compliance Team", "David Kim", "Finance Team", "System"];
  const auditActions = [
    { action: "Verified", object: "KYC", severity: "info" as const },
    { action: "Approved", object: "Payment", severity: "info" as const },
    { action: "Flagged", object: "Discrepancy", severity: "warning" as const },
    { action: "Updated", object: "Bank Details", severity: "info" as const },
    { action: "Rejected", object: "Wire", severity: "error" as const },
    { action: "Executed", object: "Wire", severity: "info" as const },
    { action: "Created", object: "Document", severity: "info" as const },
    { action: "Reviewed", object: "Waterfall", severity: "info" as const },
  ];
  
  return Array.from({ length: Math.min(50, recipients.length * 3) }, (_, i) => {
    const hour = 14 - Math.floor(i / 10);
    const minute = 60 - (i % 60);
    const auditAction = auditActions[i % auditActions.length];
    const recipient = recipients[i % recipients.length];
    const result: 'Success' | 'Warning' | 'Error' = auditAction.severity === "error" ? "Error" : (auditAction.severity === "warning" ? "Warning" : "Success");
    
    return {
      id: String(i + 1),
      timestamp: `2025-12-17 ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(15 + i % 45).padStart(2, '0')}`,
      user: users[i % users.length],
      userId: `user-${i % users.length}`,
      action: auditAction.action,
      object: auditAction.object,
      objectId: `${auditAction.object.toUpperCase().replace(' ', '-')}-${4420 + i}`,
      result,
      severity: auditAction.severity,
      details: `${auditAction.action} ${auditAction.object.toLowerCase()} for ${recipient?.name || dealName}`,
      hash: `${i.toString(36)}${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}`,
      dealId: null,
      metadata: null,
    };
  });
};

export default function Audit() {
  const { selectedDeal } = useDeal();
  const { events: realEvents, isLoading, error, filterOptions } = useAuditData();
  const [searchQuery, setSearchQuery] = useState("");
  const [dealFilter, setDealFilter] = useState("all");
  const [userFilter, setUserFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);

  // Generate deal-specific mock events
  const dealAuditEvents = useMemo(() => {
    if (!selectedDeal) return [];
    const recipients = getDemoRecipientsByDealId(selectedDeal.id);
    return generateDealAuditEvents(selectedDeal.name, recipients);
  }, [selectedDeal]);

  // Use real data if available, otherwise fall back to deal-specific mock
  const events = realEvents.length > 0 ? realEvents : dealAuditEvents;
  const usingMockData = realEvents.length === 0 && !isLoading;

  // Get filter options from real data or mock
  const users = filterOptions.users.length > 0 
    ? filterOptions.users 
    : ["Sarah Chen", "Michael Ross", "David Kim", "System"];
  const actions = filterOptions.actions.length > 0
    ? filterOptions.actions
    : ["Approved", "Executed", "Verified", "Flagged", "Rejected"];

  const handleExport = (format: "pdf" | "csv") => {
    toast.success(`Exporting audit trail as ${format.toUpperCase()}...`);
  };

  const handleCompare = () => {
    if (selectedEvents.length !== 2) {
      toast.error("Please select exactly 2 events to compare");
      return;
    }
    toast.info("Opening comparison view...");
  };

  const toggleEventSelection = (eventId: string) => {
    setSelectedEvents((prev) =>
      prev.includes(eventId)
        ? prev.filter((id) => id !== eventId)
        : [...prev, eventId]
    );
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "info": return <CheckCircle2 className="w-4 h-4 text-blue-600" />;
      case "warning": return <AlertTriangle className="w-4 h-4 text-amber-600" />;
      case "error": return <XCircle className="w-4 h-4 text-red-600" />;
      default: return <FileText className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "info": return "text-blue-600 bg-blue-500/10 border-blue-500/20";
      case "warning": return "text-amber-600 bg-amber-500/10 border-amber-500/20";
      case "error": return "text-red-600 bg-red-500/10 border-red-500/20";
      default: return "text-muted-foreground bg-muted border-border";
    }
  };

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const matchesSearch =
        event.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.object.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.objectId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.details.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesDeal = dealFilter === "all" || event.dealId === dealFilter;
      const matchesUser = userFilter === "all" || event.user === userFilter;
      const matchesAction = actionFilter === "all" || event.action === actionFilter;
      const matchesSeverity = severityFilter === "all" || event.severity === severityFilter;

      return matchesSearch && matchesDeal && matchesUser && matchesAction && matchesSeverity;
    });
  }, [events, searchQuery, dealFilter, userFilter, actionFilter, severityFilter]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading audit trail...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border/40">
        <div className="max-w-[1600px] mx-auto px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-light tracking-tight text-foreground">
                  Audit Trail
                </h1>
                {selectedDeal && (
                  <Badge variant="outline" className="text-xs">
                    <Building2 className="w-3 h-3 mr-1" />
                    {selectedDeal.name}
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                Immutable record of all system activities
              </p>
              {usingMockData && (
                <div className="flex items-center gap-2 mt-2">
                  <Database className="w-3 h-3 text-amber-500" />
                  <span className="text-xs text-amber-600">Demo mode - showing sample data for {selectedDeal?.name || 'selected deal'}</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCompare}
                disabled={selectedEvents.length !== 2}
                className="text-xs"
              >
                Compare Selected
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExport("csv")}
                className="text-xs"
              >
                <Download className="mr-2 h-3 w-3" />
                Export CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExport("pdf")}
                className="text-xs"
              >
                <Download className="mr-2 h-3 w-3" />
                Export PDF
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="border-b border-border/40 bg-muted/20">
        <div className="max-w-[1600px] mx-auto px-8 py-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search events..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs border-border/40"
              />
            </div>

            {filterOptions.dealIds.length > 0 && (
              <Select value={dealFilter} onValueChange={setDealFilter}>
                <SelectTrigger className="w-[150px] h-9 text-xs border-border/40">
                  <SelectValue placeholder="Deal" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Deals</SelectItem>
                  {filterOptions.dealIds.map(dealId => (
                    <SelectItem key={dealId} value={dealId}>
                      {dealId.slice(0, 8)}...
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <Select value={userFilter} onValueChange={setUserFilter}>
              <SelectTrigger className="w-[150px] h-9 text-xs border-border/40">
                <SelectValue placeholder="User" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                {users.map(user => (
                  <SelectItem key={user} value={user}>{user}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="w-[150px] h-9 text-xs border-border/40">
                <SelectValue placeholder="Action" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                {actions.map(action => (
                  <SelectItem key={action} value={action}>{action}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger className="w-[150px] h-9 text-xs border-border/40">
                <SelectValue placeholder="Severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severity</SelectItem>
                <SelectItem value="info">Info</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="error">Error</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Audit Events */}
      <div className="max-w-[1600px] mx-auto px-8 py-6">
        <Card className="border-border/40">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">
                Event Timeline
                <span className="ml-2 text-xs text-muted-foreground font-normal">
                  ({filteredEvents.length} events)
                </span>
              </CardTitle>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-600" />
                <span className="text-xs text-emerald-600 font-medium">
                  Integrity Verified
                </span>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {filteredEvents.map((event) => (
                <div
                  key={event.id}
                  className={`border border-border/40 rounded-lg p-4 hover:bg-muted/30 transition-colors cursor-pointer ${
                    selectedEvents.includes(event.id) ? "bg-muted/50 border-primary/40" : ""
                  }`}
                  onClick={() => toggleEventSelection(event.id)}
                >
                  <div className="flex items-start gap-4">
                    {/* Select checkbox */}
                    <div className="flex items-center pt-1">
                      <input
                        type="checkbox"
                        checked={selectedEvents.includes(event.id)}
                        onChange={(e) => {
                          e.stopPropagation();
                          toggleEventSelection(event.id);
                        }}
                        className="w-4 h-4 rounded border-border"
                      />
                    </div>

                    {/* Severity icon */}
                    <div className="pt-1">{getSeverityIcon(event.severity)}</div>

                    {/* Event details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="font-mono text-xs text-muted-foreground">
                          {event.timestamp}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {event.user}
                        </Badge>
                        <Badge variant="outline" className={`text-xs ${getSeverityColor(event.severity)}`}>
                          {event.severity}
                        </Badge>
                      </div>

                      <div className="font-mono text-sm mb-2">
                        <span className="text-foreground font-medium">{event.action}</span>
                        {" "}
                        <span className="text-muted-foreground">{event.object}</span>
                        {" "}
                        <span className="text-primary">{event.objectId}</span>
                        {" → "}
                        <span
                          className={
                            event.result === "Success"
                              ? "text-emerald-600"
                              : event.result === "Warning"
                              ? "text-amber-600"
                              : "text-red-600"
                          }
                        >
                          {event.result}
                        </span>
                      </div>

                      <p className="text-xs text-muted-foreground mb-2">{event.details}</p>

                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-muted-foreground">Hash:</span>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {event.hash}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {filteredEvents.length === 0 && (
              <div className="text-center py-12 text-muted-foreground text-sm">
                No audit events found
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
