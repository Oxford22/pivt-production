import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { 
  Sparkles, 
  Send, 
  FileText, 
  AlertTriangle,
  CheckCircle2,
  Copy,
  Mail
} from "lucide-react";
import type { KYCRecipient } from "./RecipientKYCTable";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Array<{ type: string; name: string; date: string }>;
  action?: {
    type: "email" | "checklist";
    content: string;
  };
}

const suggestedQuestions = [
  "Why is Pacific Trust blocked?",
  "What documents are missing?",
  "Draft an email to request W-9 forms",
  "Summarize risk for this deal",
];

interface KYCAICopilotProps {
  isOpen: boolean;
  onClose: () => void;
  dealId?: string;
  recipients: KYCRecipient[];
}

export function KYCAICopilot({ isOpen, onClose, dealId, recipients }: KYCAICopilotProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content: "I'm PIVT AI, your KYC copilot. I can help you understand blockers, analyze documents, and draft communications. What would you like to know?",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    // Simulate AI response
    setTimeout(() => {
      const blockedRecipients = recipients.filter((r) => r.blockers.length > 0);
      
      let response: Message;

      if (input.toLowerCase().includes("blocked") || input.toLowerCase().includes("pacific")) {
        response = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: `Pacific Trust is blocked due to 2 issues:\n\n1. **Sanctions Match**: A potential match was found in the OFAC SDN list. The match score is 78% for a similar name. This requires manual review.\n\n2. **Bank Unverified**: Bank details have been submitted but micro-deposit verification is still pending.\n\n**Recommendation**: Review and dismiss the sanctions match if it's a false positive, then wait for bank verification to complete.`,
          sources: [
            { type: "Screening", name: "OFAC SDN Check", date: "Jan 15, 2024" },
            { type: "Bank", name: "Verification Status", date: "Jan 14, 2024" },
          ],
        };
      } else if (input.toLowerCase().includes("missing") || input.toLowerCase().includes("document")) {
        response = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: `Based on the current KYC status, the following documents are missing:\n\n• **Sarah Chen**: W-9 tax form\n• **Pacific Trust**: UBO declaration, Authorized signer verification\n• **Emily Watson**: All documents (not yet invited)\n• **Global Ventures Inc**: Formation docs need re-upload (rejected)\n\nWould you like me to draft outreach emails for any of these recipients?`,
          sources: [
            { type: "Checklist", name: "KYC Requirements", date: "Current" },
          ],
        };
      } else if (input.toLowerCase().includes("email") || input.toLowerCase().includes("draft")) {
        response = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: "Here's a draft email to request missing W-9 forms:",
          action: {
            type: "email",
            content: `Subject: Action Required: W-9 Tax Form for Acme Corp Acquisition

Dear [Recipient],

As part of the Acme Corp Acquisition closing process, we need to collect your W-9 tax form to process your payout.

Please complete and upload your W-9 using this secure link:
[SECURE UPLOAD LINK]

The link expires in 7 days. If you have any questions, please reply to this email.

Thank you for your prompt attention.

Best regards,
[Your Name]
PIVT KYC Team`,
          },
        };
      } else {
        response = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: `For this deal, here's a summary:\n\n• **Total Recipients**: ${recipients.length}\n• **Verified**: ${recipients.filter(r => r.status === "verified").length}\n• **With Blockers**: ${blockedRecipients.length}\n\n**Top Issues**:\n${blockedRecipients.slice(0, 3).map(r => `• ${r.name}: ${r.blockers.join(", ")}`).join("\n")}\n\nIs there a specific recipient or issue you'd like me to investigate?`,
        };
      }

      setMessages((prev) => [...prev, response]);
      setIsLoading(false);
    }, 1500);
  };

  const handleSuggestionClick = (question: string) => {
    setInput(question);
  };

  return (
    <Sheet open={isOpen} onOpenChange={() => onClose()}>
      <SheetContent className="w-[450px] sm:max-w-[450px] bg-card border-border p-0 flex flex-col">
        <SheetHeader className="p-4 border-b border-border">
          <SheetTitle className="flex items-center gap-2 text-foreground">
            <Sparkles className="h-5 w-5 text-primary" />
            PIVT AI Copilot
          </SheetTitle>
        </SheetHeader>

        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[90%] rounded-lg p-3 ${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted"
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>

                  {message.sources && (
                    <div className="mt-2 pt-2 border-t border-border/50">
                      <p className="text-xs text-muted-foreground mb-1">Sources:</p>
                      {message.sources.map((source, i) => (
                        <div key={i} className="flex items-center gap-1 text-xs text-muted-foreground">
                          <FileText className="h-3 w-3" />
                          {source.type}: {source.name} ({source.date})
                        </div>
                      ))}
                    </div>
                  )}

                  {message.action && (
                    <Card className="mt-3 p-3 bg-background border-border">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <Mail className="h-4 w-4" />
                          Draft Email
                        </div>
                        <Button variant="ghost" size="sm" className="h-7 gap-1">
                          <Copy className="h-3 w-3" />
                          Copy
                        </Button>
                      </div>
                      <pre className="text-xs text-muted-foreground whitespace-pre-wrap font-mono bg-muted p-2 rounded">
                        {message.action.content}
                      </pre>
                    </Card>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-muted rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 bg-primary rounded-full animate-pulse" />
                    <div className="h-2 w-2 bg-primary rounded-full animate-pulse delay-100" />
                    <div className="h-2 w-2 bg-primary rounded-full animate-pulse delay-200" />
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Suggestions */}
        {messages.length === 1 && (
          <div className="px-4 pb-2">
            <p className="text-xs text-muted-foreground mb-2">Suggested questions:</p>
            <div className="flex flex-wrap gap-2">
              {suggestedQuestions.map((q) => (
                <Button
                  key={q}
                  variant="outline"
                  size="sm"
                  className="text-xs h-7"
                  onClick={() => handleSuggestionClick(q)}
                >
                  {q}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder="Ask about KYC status, blockers, or documents..."
              className="flex-1"
            />
            <Button onClick={handleSend} disabled={!input.trim() || isLoading} size="icon">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}