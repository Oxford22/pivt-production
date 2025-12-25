import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  CheckCircle2, 
  Circle, 
  AlertTriangle, 
  Upload, 
  ExternalLink,
  Send,
  User,
  Building2,
  Shield,
  Briefcase
} from "lucide-react";
import { format } from "date-fns";
import type { KYCRecipient } from "./RecipientKYCTable";
import { KYCChecklist } from "./KYCChecklist";
import { KYCDocumentUpload } from "./KYCDocumentUpload";
import { KYCScreeningPanel } from "./KYCScreeningPanel";
import { KYCBankDetails } from "./KYCBankDetails";
import { KYCAuditTimeline } from "./KYCAuditTimeline";

interface RecipientKYCDrawerProps {
  recipientId: string | null;
  onClose: () => void;
  recipients: KYCRecipient[];
}

const typeIcons = {
  individual: User,
  entity: Building2,
  trust: Shield,
  employee: Briefcase,
};

export function RecipientKYCDrawer({ recipientId, onClose, recipients }: RecipientKYCDrawerProps) {
  const recipient = recipients.find((r) => r.id === recipientId);
  const [activeTab, setActiveTab] = useState("checklist");

  if (!recipient) {
    return (
      <Sheet open={!!recipientId} onOpenChange={() => onClose()}>
        <SheetContent className="w-[600px] sm:max-w-[600px] bg-card border-border">
          <div className="flex items-center justify-center h-full text-muted-foreground">
            Recipient not found
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  const TypeIcon = typeIcons[recipient.type];

  return (
    <Sheet open={!!recipientId} onOpenChange={() => onClose()}>
      <SheetContent className="w-[600px] sm:max-w-[600px] bg-card border-border p-0">
        <SheetHeader className="p-6 border-b border-border">
          <div className="flex items-start justify-between">
            <div>
              <SheetTitle className="text-xl text-foreground flex items-center gap-2">
                {recipient.name}
              </SheetTitle>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline" className="capitalize">
                  <TypeIcon className="h-3 w-3 mr-1" />
                  {recipient.type}
                </Badge>
                <Badge
                  variant="outline"
                  className={
                    recipient.status === "verified"
                      ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                      : recipient.status === "failed"
                      ? "bg-destructive/10 text-destructive border-destructive/20"
                      : "bg-amber-500/10 text-amber-500 border-amber-500/20"
                  }
                >
                  {recipient.status.replace("_", " ")}
                </Badge>
              </div>
            </div>
            <Button variant="outline" size="sm" className="gap-2">
              <Send className="h-4 w-4" />
              Send KYC Link
            </Button>
          </div>
        </SheetHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1">
          <TabsList className="w-full justify-start rounded-none border-b border-border bg-transparent px-6">
            <TabsTrigger value="checklist" className="data-[state=active]:bg-muted">
              Checklist
            </TabsTrigger>
            <TabsTrigger value="documents" className="data-[state=active]:bg-muted">
              Documents
            </TabsTrigger>
            <TabsTrigger value="screening" className="data-[state=active]:bg-muted">
              Screening
            </TabsTrigger>
            <TabsTrigger value="bank" className="data-[state=active]:bg-muted">
              Bank Details
            </TabsTrigger>
            <TabsTrigger value="audit" className="data-[state=active]:bg-muted">
              Audit Log
            </TabsTrigger>
          </TabsList>

          <ScrollArea className="h-[calc(100vh-180px)]">
            <TabsContent value="checklist" className="p-6 mt-0">
              <KYCChecklist recipientType={recipient.type} recipientId={recipient.id} />
            </TabsContent>

            <TabsContent value="documents" className="p-6 mt-0">
              <KYCDocumentUpload recipientId={recipient.id} recipientType={recipient.type} />
            </TabsContent>

            <TabsContent value="screening" className="p-6 mt-0">
              <KYCScreeningPanel recipientId={recipient.id} recipientName={recipient.name} />
            </TabsContent>

            <TabsContent value="bank" className="p-6 mt-0">
              <KYCBankDetails recipientId={recipient.id} />
            </TabsContent>

            <TabsContent value="audit" className="p-6 mt-0">
              <KYCAuditTimeline recipientId={recipient.id} />
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}