/**
 * KYC Verification Flow Component
 * Uses Persona for embedded identity verification
 */

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  User,
  Building,
  Shield,
  FileCheck,
  Fingerprint,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import { personaApi, type PersonaInquiry, type InquiryStatus } from "@/lib/integrations/persona";
import { toast } from "sonner";

// ============ Types ============

interface KYCVerificationFlowProps {
  partyId: string;
  partyName: string;
  partyType: "individual" | "business";
  onComplete?: (status: "passed" | "failed") => void;
  onError?: (error: Error) => void;
}

interface VerificationStep {
  id: string;
  name: string;
  description: string;
  icon: React.ElementType;
  status: "pending" | "in_progress" | "passed" | "failed";
}

// ============ Status Badge ============

function StatusBadge({ status }: { status: InquiryStatus }) {
  const config: Record<InquiryStatus, { color: string; icon: React.ElementType; label: string }> = {
    created: { color: "bg-slate-500/10 text-slate-500", icon: Clock, label: "Created" },
    pending: { color: "bg-yellow-500/10 text-yellow-500", icon: Clock, label: "Pending" },
    completed: { color: "bg-blue-500/10 text-blue-500", icon: FileCheck, label: "Completed" },
    failed: { color: "bg-red-500/10 text-red-500", icon: XCircle, label: "Failed" },
    expired: { color: "bg-orange-500/10 text-orange-500", icon: AlertTriangle, label: "Expired" },
    needs_review: { color: "bg-purple-500/10 text-purple-500", icon: AlertTriangle, label: "Needs Review" },
    approved: { color: "bg-green-500/10 text-green-500", icon: CheckCircle2, label: "Approved" },
    declined: { color: "bg-red-500/10 text-red-500", icon: XCircle, label: "Declined" },
  };

  const { color, icon: Icon, label } = config[status] || config.pending;

  return (
    <Badge variant="outline" className={`${color} border-current`}>
      <Icon className="h-3 w-3 mr-1" />
      {label}
    </Badge>
  );
}

// ============ Verification Steps Display ============

function VerificationSteps({ steps }: { steps: VerificationStep[] }) {
  const getStepColor = (status: VerificationStep["status"]) => {
    switch (status) {
      case "passed":
        return "text-green-500";
      case "failed":
        return "text-red-500";
      case "in_progress":
        return "text-blue-500";
      default:
        return "text-muted-foreground";
    }
  };

  return (
    <div className="space-y-3">
      {steps.map((step, index) => (
        <div key={step.id} className="flex items-start gap-3">
          <div
            className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
              step.status === "passed"
                ? "bg-green-500/10"
                : step.status === "failed"
                ? "bg-red-500/10"
                : step.status === "in_progress"
                ? "bg-blue-500/10"
                : "bg-muted"
            }`}
          >
            <step.icon className={`h-4 w-4 ${getStepColor(step.status)}`} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-medium text-sm">{step.name}</span>
              {step.status === "passed" && <CheckCircle2 className="h-4 w-4 text-green-500" />}
              {step.status === "failed" && <XCircle className="h-4 w-4 text-red-500" />}
            </div>
            <p className="text-xs text-muted-foreground">{step.description}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ============ Main Component ============

export function KYCVerificationFlow({
  partyId,
  partyName,
  partyType,
  onComplete,
  onError,
}: KYCVerificationFlowProps) {
  const [inquiry, setInquiry] = useState<PersonaInquiry | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isStarting, setIsStarting] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);

  // Fetch existing inquiry
  useEffect(() => {
    const fetchInquiry = async () => {
      setIsLoading(true);
      try {
        const inquiries = await personaApi.listInquiries(partyId);
        if (inquiries.length > 0) {
          // Get most recent inquiry
          setInquiry(inquiries[0]);
        }
      } catch (err) {
        console.error("Failed to fetch inquiry:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchInquiry();
  }, [partyId]);

  // Start new verification
  const handleStartVerification = async () => {
    setIsStarting(true);
    try {
      const newInquiry = await personaApi.createInquiry({
        partyId,
        partyType,
      });
      setInquiry(newInquiry);
      setShowVerificationModal(true);
      toast.success("Verification started");
    } catch (err) {
      const error = err instanceof Error ? err : new Error("Failed to start verification");
      toast.error(error.message);
      onError?.(error);
    } finally {
      setIsStarting(false);
    }
  };

  // Resume existing verification
  const handleResumeVerification = async () => {
    if (!inquiry) return;
    setIsStarting(true);
    try {
      await personaApi.resumeInquiry(inquiry.id);
      setShowVerificationModal(true);
    } catch (err) {
      toast.error("Failed to resume verification");
    } finally {
      setIsStarting(false);
    }
  };

  // Build verification steps
  const getVerificationSteps = (): VerificationStep[] => {
    if (!inquiry) {
      return [
        { id: "id", name: "Government ID", description: "Verify identity document", icon: FileCheck, status: "pending" },
        { id: "selfie", name: "Selfie", description: "Take a selfie for matching", icon: User, status: "pending" },
        { id: "database", name: "Database Check", description: "Cross-reference databases", icon: Shield, status: "pending" },
      ];
    }

    return inquiry.verifications.map((v) => ({
      id: v.id,
      name: v.type === "government-id" ? "Government ID" : v.type === "selfie" ? "Selfie" : "Database Check",
      description: `Verification ${v.status}`,
      icon: v.type === "government-id" ? FileCheck : v.type === "selfie" ? User : Shield,
      status: v.status === "passed" ? "passed" : v.status === "failed" ? "failed" : v.status === "pending" ? "in_progress" : "pending",
    }));
  };

  const progress = inquiry
    ? (inquiry.verifications.filter((v) => v.status === "passed").length / Math.max(inquiry.verifications.length, 1)) * 100
    : 0;

  if (isLoading) {
    return (
      <Card className="bg-card/50 backdrop-blur border-border/50">
        <CardContent className="p-6 space-y-4">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="bg-card/50 backdrop-blur border-border/50">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              {partyType === "individual" ? (
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="h-5 w-5 text-primary" />
                </div>
              ) : (
                <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                  <Building className="h-5 w-5 text-blue-500" />
                </div>
              )}
              <div>
                <CardTitle className="text-lg">{partyName}</CardTitle>
                <CardDescription>
                  {partyType === "individual" ? "Individual" : "Business"} KYC Verification
                </CardDescription>
              </div>
            </div>
            {inquiry && <StatusBadge status={inquiry.status} />}
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Progress */}
          {inquiry && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Verification Progress</span>
                <span className="font-medium">{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          )}

          {/* Verification Steps */}
          <VerificationSteps steps={getVerificationSteps()} />

          {/* Status Messages */}
          {inquiry?.status === "approved" && (
            <Alert className="bg-green-500/10 border-green-500/20">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              <AlertDescription className="text-green-500">
                Identity verified successfully on{" "}
                {inquiry.completedAt ? new Date(inquiry.completedAt).toLocaleDateString() : "—"}
              </AlertDescription>
            </Alert>
          )}

          {inquiry?.status === "declined" && (
            <Alert className="bg-red-500/10 border-red-500/20">
              <XCircle className="h-4 w-4 text-red-500" />
              <AlertDescription className="text-red-500">
                Verification was declined. Please contact support or retry with valid documents.
              </AlertDescription>
            </Alert>
          )}

          {inquiry?.status === "expired" && (
            <Alert className="bg-orange-500/10 border-orange-500/20">
              <AlertTriangle className="h-4 w-4 text-orange-500" />
              <AlertDescription className="text-orange-500">
                Verification session expired. Please start a new verification.
              </AlertDescription>
            </Alert>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            {!inquiry || inquiry.status === "expired" || inquiry.status === "declined" ? (
              <Button onClick={handleStartVerification} disabled={isStarting} className="flex-1">
                <Fingerprint className="h-4 w-4 mr-2" />
                {isStarting ? "Starting..." : "Start Verification"}
              </Button>
            ) : inquiry.status === "pending" || inquiry.status === "created" ? (
              <Button onClick={handleResumeVerification} disabled={isStarting} className="flex-1">
                <RefreshCw className="h-4 w-4 mr-2" />
                {isStarting ? "Loading..." : "Continue Verification"}
              </Button>
            ) : null}

            {inquiry && (inquiry.status === "approved" || inquiry.status === "completed") && (
              <Button variant="outline" className="flex-1">
                <FileCheck className="h-4 w-4 mr-2" />
                View Certificate
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Verification Modal */}
      <Dialog open={showVerificationModal} onOpenChange={setShowVerificationModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Identity Verification</DialogTitle>
            <DialogDescription>
              Complete the verification process in the window below. You'll need a valid government ID and camera access.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-[400px] bg-muted rounded-lg flex items-center justify-center">
            <div className="text-center space-y-3">
              <Fingerprint className="h-12 w-12 text-muted-foreground mx-auto" />
              <p className="text-sm text-muted-foreground">
                Persona verification widget would load here
              </p>
              <Button variant="outline" size="sm">
                <ExternalLink className="h-4 w-4 mr-2" />
                Open in new window
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ============ Party Compliance Status Card ============

export function PartyComplianceStatus({
  partyId,
  partyName,
  kycStatus,
  amlStatus,
  lastVerificationDate,
}: {
  partyId: string;
  partyName: string;
  kycStatus: "pending" | "in_progress" | "verified" | "failed" | "expired";
  amlStatus: "clear" | "flagged" | "under_review";
  lastVerificationDate?: string;
}) {
  const getKycColor = () => {
    switch (kycStatus) {
      case "verified":
        return "text-green-500 bg-green-500/10";
      case "failed":
      case "expired":
        return "text-red-500 bg-red-500/10";
      case "in_progress":
        return "text-blue-500 bg-blue-500/10";
      default:
        return "text-yellow-500 bg-yellow-500/10";
    }
  };

  const getAmlColor = () => {
    switch (amlStatus) {
      case "clear":
        return "text-green-500 bg-green-500/10";
      case "flagged":
        return "text-red-500 bg-red-500/10";
      default:
        return "text-yellow-500 bg-yellow-500/10";
    }
  };

  const overallRisk = kycStatus === "verified" && amlStatus === "clear" ? "low" : amlStatus === "flagged" ? "high" : "medium";

  return (
    <Card className="bg-card/50 backdrop-blur border-border/50">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-4">
          <span className="font-medium">{partyName}</span>
          <Badge
            variant="outline"
            className={
              overallRisk === "low"
                ? "bg-green-500/10 text-green-500"
                : overallRisk === "high"
                ? "bg-red-500/10 text-red-500"
                : "bg-yellow-500/10 text-yellow-500"
            }
          >
            {overallRisk.toUpperCase()} RISK
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className={`p-3 rounded-lg ${getKycColor()}`}>
            <div className="text-xs opacity-80 mb-1">KYC Status</div>
            <div className="font-medium capitalize">{kycStatus.replace("_", " ")}</div>
          </div>
          <div className={`p-3 rounded-lg ${getAmlColor()}`}>
            <div className="text-xs opacity-80 mb-1">AML Status</div>
            <div className="font-medium capitalize">{amlStatus.replace("_", " ")}</div>
          </div>
        </div>

        {lastVerificationDate && (
          <p className="text-xs text-muted-foreground mt-3">
            Last verified: {new Date(lastVerificationDate).toLocaleDateString()}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
