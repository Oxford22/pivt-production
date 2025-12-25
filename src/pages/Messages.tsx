import { useState, useMemo } from "react";
import { Send, Paperclip, CheckCircle2, Search, ChevronDown, ChevronRight, Clock, FileSignature } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { useDeal } from "@/contexts/DealContext";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

// Triple signature status type
interface TripleSignature {
  buyerCounsel: {
    signed: boolean;
    signedBy: string | null;
    signedAt: string | null;
    firm: string;
  };
  sellerCounsel: {
    signed: boolean;
    signedBy: string | null;
    signedAt: string | null;
    firm: string;
  };
  thirdParty: {
    signed: boolean;
    signedBy: string | null;
    signedAt: string | null;
    firm: string;
    role: string;
  };
}

// Mock thread generator
const generateMockThreads = (dealName?: string) => {
  const dealLabels = dealName ? [dealName] : ["Acme Corp Acquisition", "Tech Merger Q4", "Healthcare Consolidation", "Energy Sector Deal"];
  const lastMessages = ["Payment approved. Proceed with wire.", "KYC documentation received", "Waterfall approved by counsel", "Document review required"];
  const senders = ["Sarah Chen", "Michael Ross", "Finance Team", "Compliance"];
  const statuses = ["pending_signoff", "in_progress", "completed", "action_required"] as const;

  const generateTripleSignature = (index: number): TripleSignature => {
    const scenarios: TripleSignature[] = [
      {
        buyerCounsel: { signed: false, signedBy: null, signedAt: null, firm: "Kirkland & Ellis" },
        sellerCounsel: { signed: false, signedBy: null, signedAt: null, firm: "Wachtell Lipton" },
        thirdParty: { signed: false, signedBy: null, signedAt: null, firm: "JPMorgan Escrow", role: "Escrow Agent" }
      },
      {
        buyerCounsel: { signed: true, signedBy: "Michael Ross", signedAt: "Nov 14, 2:45 PM", firm: "Kirkland & Ellis" },
        sellerCounsel: { signed: false, signedBy: null, signedAt: null, firm: "Wachtell Lipton" },
        thirdParty: { signed: false, signedBy: null, signedAt: null, firm: "Computershare", role: "Paying Agent" }
      },
      {
        buyerCounsel: { signed: true, signedBy: "Michael Ross", signedAt: "Nov 14, 2:45 PM", firm: "Kirkland & Ellis" },
        sellerCounsel: { signed: true, signedBy: "Sarah Chen", signedAt: "Nov 14, 3:12 PM", firm: "Wachtell Lipton" },
        thirdParty: { signed: true, signedBy: "James Wilson", signedAt: "Nov 14, 4:00 PM", firm: "BNY Mellon", role: "Escrow Agent" }
      },
      {
        buyerCounsel: { signed: false, signedBy: null, signedAt: null, firm: "Sullivan & Cromwell" },
        sellerCounsel: { signed: true, signedBy: "Emily Rodriguez", signedAt: "Nov 14, 1:30 PM", firm: "Skadden Arps" },
        thirdParty: { signed: true, signedBy: "Amanda Foster", signedAt: "Nov 14, 2:00 PM", firm: "Wilmington Trust", role: "Paying Agent" }
      }
    ];
    return scenarios[index % scenarios.length];
  };

  return Array.from({ length: 12 }, (_, i) => ({
    id: String(i + 1),
    dealLabel: dealLabels[i % dealLabels.length],
    lastMessage: lastMessages[i % lastMessages.length],
    lastSender: senders[i % senders.length],
    timestamp: i === 0 ? "2h ago" : i < 5 ? `${i * 2 + 3}h ago` : `${i - 4}d ago`,
    unread: i % 4 === 0,
    status: statuses[i % statuses.length],
    dealValue: `$${(Math.random() * 500 + 50).toFixed(0)}M`,
    tripleSignature: generateTripleSignature(i)
  }));
};

const generateMockMessages = (threadId: number) => {
  const senders = ["Sarah Chen", "Finance Team", "Michael Ross", "Compliance", "You"];
  const messages = [
    "Payment approved. Proceed with wire.",
    "Wire sent via JPMorgan. Reference: WR-2024-4431.",
    "Confirmed. Wire received by recipient.",
    "KYC documentation has been submitted for review.",
    "All compliance checks passed. Ready for approval."
  ];

  return Array.from({ length: 8 + (threadId % 5) }, (_, i) => ({
    id: String(i + 1),
    sender: senders[i % senders.length],
    content: messages[i % messages.length],
    timestamp: `Nov 14, ${10 + Math.floor(i / 2)}:${(i * 7) % 60}${(i * 7) % 60 < 10 ? '0' : ''} AM`,
    isCurrentUser: senders[i % senders.length] === "You",
    linkedItem: i % 4 === 1 ? {
      id: `KYC-${4420 + i}`,
      label: `KYC for Recipient ${i}`
    } : null
  }));
};

export default function Messages() {
  const { selectedDeal } = useDeal();
  const mockThreads = useMemo(() => generateMockThreads(selectedDeal?.name), [selectedDeal]);
  const mockMessages = useMemo(() => generateMockMessages(1), []);

  const [selectedThread, setSelectedThread] = useState(mockThreads[0]);
  const [currentMessages, setCurrentMessages] = useState(mockMessages);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [approvalExpanded, setApprovalExpanded] = useState(false);

  const handleThreadSelect = (thread: typeof mockThreads[0]) => {
    setSelectedThread(thread);
    setCurrentMessages(generateMockMessages(parseInt(thread.id)));
  };

  const handleSendMessage = () => {
    if (!newMessage.trim()) return;
    toast.success("Message sent");
    setNewMessage("");
  };

  const handleTripleSignature = (party: 'buyer' | 'seller' | 'thirdParty') => {
    const partyNames = { buyer: 'Buyer Counsel', seller: 'Seller Counsel', thirdParty: 'Third-Party Agent' };
    toast.success(`${partyNames[party]} signature recorded`);
  };

  const filteredThreads = mockThreads.filter(thread =>
    thread.dealLabel.toLowerCase().includes(searchQuery.toLowerCase()) ||
    thread.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pendingSignoffs = mockThreads.filter(t => t.status === "pending_signoff").length;
  const actionRequired = mockThreads.filter(t => t.status === "action_required").length;

  const tripleSignature = selectedThread?.tripleSignature || {
    buyerCounsel: { signed: false, signedBy: null, signedAt: null, firm: "N/A" },
    sellerCounsel: { signed: false, signedBy: null, signedAt: null, firm: "N/A" },
    thirdParty: { signed: false, signedBy: null, signedAt: null, firm: "N/A", role: "Third Party" }
  };

  const signedCount = [tripleSignature.buyerCounsel.signed, tripleSignature.sellerCounsel.signed, tripleSignature.thirdParty.signed].filter(Boolean).length;

  if (!selectedThread) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Simple Header */}
      <div className="border-b border-border bg-background">
        <div className="max-w-[1400px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-medium text-foreground">Messages</h1>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              {pendingSignoffs > 0 && <span>{pendingSignoffs} pending</span>}
              {actionRequired > 0 && <span>{actionRequired} action needed</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Two-Column Layout */}
      <div className="max-w-[1400px] mx-auto px-6 py-4">
        <div className="grid grid-cols-[320px_1fr] gap-4 h-[calc(100vh-120px)]">
          
          {/* Thread List */}
          <div className="border border-border rounded-lg bg-card flex flex-col overflow-hidden">
            <div className="p-3 border-b border-border">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 text-sm bg-muted/50 border-0"
                />
              </div>
            </div>

            <ScrollArea className="flex-1">
              <div className="py-1">
                {filteredThreads.map((thread) => (
                  <div
                    key={thread.id}
                    onClick={() => handleThreadSelect(thread)}
                    className={`px-3 py-3 cursor-pointer border-b border-border/50 transition-colors ${
                      selectedThread.id === thread.id
                        ? "bg-muted"
                        : "hover:bg-muted/50"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {thread.unread && (
                        <div className="w-2 h-2 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-0.5">
                          <span className={`text-sm truncate ${thread.unread ? 'font-semibold text-foreground' : 'font-medium text-foreground'}`}>
                            {thread.dealLabel}
                          </span>
                          <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
                            {thread.timestamp}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {thread.lastSender}: {thread.lastMessage}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted-foreground">{thread.dealValue}</span>
                          {thread.status === "pending_signoff" && (
                            <span className="text-xs text-amber-600">Pending sign-off</span>
                          )}
                          {thread.status === "action_required" && (
                            <span className="text-xs text-destructive">Action required</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>

          {/* Message View */}
          <div className="border border-border rounded-lg bg-card flex flex-col overflow-hidden">
            {/* Thread Header */}
            <div className="px-4 py-3 border-b border-border">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-medium text-foreground">{selectedThread.dealLabel}</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">{selectedThread.dealValue}</p>
                </div>
              </div>
            </div>

            {/* Collapsible Approval Status */}
            <Collapsible open={approvalExpanded} onOpenChange={setApprovalExpanded}>
              <CollapsibleTrigger asChild>
                <div className="px-4 py-2 border-b border-border bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-2">
                    {approvalExpanded ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                    <span className="text-sm text-foreground">
                      Approval Status: {signedCount} of 3 signatures
                    </span>
                    {signedCount < 3 && (
                      <span className="text-xs text-muted-foreground">
                        · Awaiting {[
                          !tripleSignature.buyerCounsel.signed && "Buyer",
                          !tripleSignature.sellerCounsel.signed && "Seller",
                          !tripleSignature.thirdParty.signed && "Agent"
                        ].filter(Boolean).join(", ")}
                      </span>
                    )}
                    {signedCount === 3 && (
                      <span className="text-xs text-emerald-600">· Fully authorized</span>
                    )}
                  </div>
                </div>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="px-4 py-3 border-b border-border bg-muted/20 space-y-2">
                  {/* Buyer */}
                  <div className="flex items-center justify-between py-1">
                    <div className="flex items-center gap-3">
                      {tripleSignature.buyerCounsel.signed ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <div className="h-4 w-4 rounded-full border-2 border-muted-foreground/30" />
                      )}
                      <div>
                        <span className="text-sm text-foreground">Buyer Counsel</span>
                        <span className="text-xs text-muted-foreground ml-2">
                          {tripleSignature.buyerCounsel.signed
                            ? `${tripleSignature.buyerCounsel.signedBy} · ${tripleSignature.buyerCounsel.signedAt}`
                            : "Pending"}
                        </span>
                      </div>
                    </div>
                    {!tripleSignature.buyerCounsel.signed && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleTripleSignature('buyer')}
                        className="h-7 text-xs"
                      >
                        Sign
                      </Button>
                    )}
                  </div>
                  {/* Seller */}
                  <div className="flex items-center justify-between py-1">
                    <div className="flex items-center gap-3">
                      {tripleSignature.sellerCounsel.signed ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <div className="h-4 w-4 rounded-full border-2 border-muted-foreground/30" />
                      )}
                      <div>
                        <span className="text-sm text-foreground">Seller Counsel</span>
                        <span className="text-xs text-muted-foreground ml-2">
                          {tripleSignature.sellerCounsel.signed
                            ? `${tripleSignature.sellerCounsel.signedBy} · ${tripleSignature.sellerCounsel.signedAt}`
                            : "Pending"}
                        </span>
                      </div>
                    </div>
                    {!tripleSignature.sellerCounsel.signed && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleTripleSignature('seller')}
                        className="h-7 text-xs"
                      >
                        Sign
                      </Button>
                    )}
                  </div>
                  {/* Third Party */}
                  <div className="flex items-center justify-between py-1">
                    <div className="flex items-center gap-3">
                      {tripleSignature.thirdParty.signed ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <div className="h-4 w-4 rounded-full border-2 border-muted-foreground/30" />
                      )}
                      <div>
                        <span className="text-sm text-foreground">{tripleSignature.thirdParty.role}</span>
                        <span className="text-xs text-muted-foreground ml-2">
                          {tripleSignature.thirdParty.signed
                            ? `${tripleSignature.thirdParty.signedBy} · ${tripleSignature.thirdParty.signedAt}`
                            : "Pending"}
                        </span>
                      </div>
                    </div>
                    {!tripleSignature.thirdParty.signed && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleTripleSignature('thirdParty')}
                        className="h-7 text-xs"
                      >
                        Sign
                      </Button>
                    )}
                  </div>
                  {signedCount === 3 && (
                    <div className="pt-2">
                      <Button
                        size="sm"
                        onClick={() => toast.success("Disbursement initiated")}
                        className="w-full h-8 text-xs bg-emerald-600 hover:bg-emerald-700"
                      >
                        Execute Disbursement
                      </Button>
                    </div>
                  )}
                </div>
              </CollapsibleContent>
            </Collapsible>

            {/* Messages */}
            <ScrollArea className="flex-1">
              <div className="p-4 space-y-6">
                {currentMessages.map((message) => (
                  <div key={message.id}>
                    {!message.isCurrentUser ? (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-foreground">{message.sender}</span>
                          <span className="text-xs text-muted-foreground">{message.timestamp}</span>
                        </div>
                        <p className="text-sm text-foreground/90 leading-relaxed">{message.content}</p>
                        {message.linkedItem && (
                          <div className="mt-2 inline-flex items-center gap-2 px-2 py-1 bg-muted rounded text-xs text-muted-foreground">
                            <Paperclip className="h-3 w-3" />
                            {message.linkedItem.id} · {message.linkedItem.label}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="pl-8">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-foreground">You</span>
                          <span className="text-xs text-muted-foreground">{message.timestamp}</span>
                        </div>
                        <div className="bg-primary/5 rounded-lg px-3 py-2">
                          <p className="text-sm text-foreground/90 leading-relaxed">{message.content}</p>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>

            {/* Compose Bar */}
            <div className="p-3 border-t border-border">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" className="h-9 w-9 p-0 text-muted-foreground">
                  <Paperclip className="h-4 w-4" />
                </Button>
                <Input
                  placeholder="Type a message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                  className="flex-1 h-9 text-sm border-0 bg-muted/50"
                />
                <Button
                  size="sm"
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim()}
                  className="h-9 px-4"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
