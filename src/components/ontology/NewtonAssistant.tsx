import { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, X, Sparkles, Bot, User, Copy, ThumbsUp, ThumbsDown, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

// Chat message interface
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  feedback?: 'positive' | 'negative';
}

// Newton context for ontology-aware responses
interface NewtonContext {
  dealName?: string;
  totalObjects?: number;
  totalLinks?: number;
  readyAmount?: number;
  blockedAmount?: number;
  activeBlockers?: number;
}

interface NewtonAssistantProps {
  context?: NewtonContext;
  onClose?: () => void;
  className?: string;
  position?: 'fixed' | 'inline';
}

// Generate contextual responses based on user query
function generateResponse(query: string, context: NewtonContext): string {
  const lower = query.toLowerCase();
  const { dealName = 'CloudMatrix Acquisition', totalObjects = 847, totalLinks = 1204, readyAmount = 58.2, blockedAmount = 2.8, activeBlockers = 3 } = context;

  // Deal-related queries
  if (lower.includes('deal') || lower.includes('transaction')) {
    return `The Deal object is the central entity in PIVT. It connects to Parties (shareholders, buyers, counsel), Amounts (calculated from cap table/waterfall), Documents (SPA, cap table), and Verifications (KYC, bank). Currently tracking ${totalObjects} objects with ${totalLinks} links across ${dealName}.`;
  }
  
  // Party-related queries
  if (lower.includes('party') || lower.includes('parties') || lower.includes('shareholder')) {
    return `Parties represent stakeholders in the transaction. They have:

**Properties**: name, type, role, jurisdiction, tax status
**Functions**: calculateEntitlement(), verifyKYC(), validateBanking()
**Actions**: resolveBlocker, executePayment, sendNotification
**Automations**: notifyOnStatusChange, escalateOnDelay

178 Party objects are currently linked to this deal.`;
  }
  
  // Blocker-related queries
  if (lower.includes('blocker') || lower.includes('blocked') || lower.includes('issue')) {
    return `There are ${activeBlockers} active blockers totaling $${blockedAmount}B:

1. **Tax Elections** - 3 parties, $1.8M blocked
   → Action: Submit W-8BEN/W-9 forms
   
2. **Bank Verification** - 1 party, $1.2M blocked
   → Action: Verify wire instructions
   
3. **Counsel Approval** - 1 party, $912M blocked
   → Action: Obtain legal sign-off

The RESOLVE BLOCKER action can be triggered from any blocked Party object.`;
  }
  
  // Amount/Payment queries
  if (lower.includes('amount') || lower.includes('payment') || lower.includes('wire') || lower.includes('money')) {
    return `Amounts flow from Deal → Party through the CALC WATERFALL function.

**Current Status**:
- Ready for execution: $${readyAmount}B
- Blocked: $${blockedAmount}B

**Payment Flow**:
1. CALC WATERFALL → Determines entitlements
2. CALC TAX → Applies withholdings
3. EXECUTE PAYMENT → Initiates wires
4. CALL WIRE → Bank API integration
5. NOTIFY → Confirms completion`;
  }
  
  // Waterfall/Calculation queries
  if (lower.includes('waterfall') || lower.includes('calculate') || lower.includes('entitlement')) {
    return `The CALC WATERFALL function processes the cap table to determine each party's entitlement:

**Calculation Order**:
1. **Liquidation Preferences** - Senior preferred first
2. **Participation Rights** - Participating vs non-participating
3. **Pro-rata Allocations** - Common stock distribution
4. **Tax Withholdings** - Federal/state/international

**Inputs**: Cap Table, SPA terms, Tax elections
**Outputs**: Per-party Amount objects with breakdown`;
  }
  
  // Document queries
  if (lower.includes('document') || lower.includes('spa') || lower.includes('cap table')) {
    return `Documents are parsed and linked to the ontology:

**Document Types**:
- **Cap Table** → Parsed by PARSE CAP function
- **SPA** → Defines deal terms and conditions
- **Banking Forms** → Wire instructions, W-8/W-9
- **Legal Opinions** → Counsel sign-offs

**Functions**:
- PARSE CAP: Extracts ownership structure
- GEN REPORT: Creates distribution reports
- VALIDATE: Checks document completeness`;
  }
  
  // Verification/Compliance queries
  if (lower.includes('verify') || lower.includes('kyc') || lower.includes('compliance') || lower.includes('audit')) {
    return `Verification ensures regulatory compliance:

**KYC Process**:
1. CALL KYC → Identity verification API
2. VERIFY BANK → Banking details validation
3. CHECK COMPLIANCE → OFAC/sanctions screening

**Audit Trail**:
- Every action is logged with timestamp
- User attribution for all changes
- Immutable history for compliance

**Current Status**: 94% of parties verified`;
  }
  
  // How it works queries
  if ((lower.includes('how') && lower.includes('work')) || lower.includes('explain') || lower.includes('overview')) {
    return `**PIVT Ontology Overview**

The ontology maps deal data to semantic objects:

**Data Flow**:
1. **Ingest** → Cap Table, SPA, Banking data
2. **Parse** → Extract structured information
3. **Link** → Connect related objects
4. **Verify** → KYC, compliance checks
5. **Calculate** → Waterfall, taxes
6. **Execute** → Payments, notifications

**Object Types**:
- Deal (central entity)
- Party (stakeholders)
- Amount (calculations)
- Document (source files)
- Verification (compliance)
- Payment (execution)

Everything is linked and auditable.`;
  }
  
  // Default response
  return `I can help you understand any part of the PIVT ontology. Try asking about:

• **Deal structure** - How deals are organized
• **Party relationships** - Stakeholder connections
• **Blockers & resolutions** - What's holding up payments
• **Amount calculations** - Waterfall and entitlements
• **Data flows** - How information moves through the system
• **Functions & Actions** - What operations are available

What would you like to know more about?`;
}

// Suggested questions for quick access
const suggestedQuestions = [
  "How do deals work?",
  "What's blocking payments?",
  "Explain party relationships",
  "How does the waterfall calculate?",
];

export function NewtonAssistant({ context = {}, onClose, className, position = 'fixed' }: NewtonAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: "Welcome to PIVT Ontology. I'm Newton, your AI assistant. Ask me anything about the deal structure, party relationships, or data flows.",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Handle sending a message
  const handleSend = useCallback((text: string) => {
    if (!text.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: text.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    // Simulate typing delay
    setTimeout(() => {
      const response = generateResponse(text, context);
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMessage]);
      setIsTyping(false);
    }, 800 + Math.random() * 400);
  }, [context]);

  // Handle feedback
  const handleFeedback = useCallback((messageId: string, feedback: 'positive' | 'negative') => {
    setMessages(prev => prev.map(msg => 
      msg.id === messageId ? { ...msg, feedback } : msg
    ));
  }, []);

  // Copy message to clipboard
  const handleCopy = useCallback((content: string) => {
    navigator.clipboard.writeText(content);
  }, []);

  // Reset conversation
  const handleReset = useCallback(() => {
    setMessages([{
      id: '1',
      role: 'assistant',
      content: "Welcome to PIVT Ontology. I'm Newton, your AI assistant. Ask me anything about the deal structure, party relationships, or data flows.",
      timestamp: new Date(),
    }]);
  }, []);

  const containerClasses = position === 'fixed' 
    ? "fixed bottom-6 right-6 w-[420px] max-h-[75vh] z-50"
    : "w-full h-full";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      className={cn(
        "bg-white border-2 border-black rounded-xl flex flex-col shadow-2xl",
        containerClasses,
        className
      )}
    >
      {/* Header */}
      <div className="p-4 border-b-2 border-black flex items-center justify-between bg-gray-50 rounded-t-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-black rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-lg">N</span>
          </div>
          <div>
            <div className="font-bold text-sm text-black flex items-center gap-2">
              Newton
              <Sparkles className="h-3 w-3 text-amber-500" />
            </div>
            <div className="text-xs text-gray-500">PIVT Ontology Assistant</div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={handleReset} className="h-8 w-8">
            <RotateCcw className="h-4 w-4" />
          </Button>
          {onClose && (
            <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-4">
          {messages.map((msg) => (
            <div key={msg.id} className={cn("flex gap-3", msg.role === 'user' ? "flex-row-reverse" : "")}>
              {/* Avatar */}
              <div className={cn(
                "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0",
                msg.role === 'assistant' ? "bg-black" : "bg-gray-200"
              )}>
                {msg.role === 'assistant' ? (
                  <Bot className="h-4 w-4 text-white" />
                ) : (
                  <User className="h-4 w-4 text-gray-600" />
                )}
              </div>

              {/* Message content */}
              <div className={cn("flex-1 max-w-[85%]", msg.role === 'user' ? "text-right" : "")}>
                <div className={cn(
                  "px-4 py-3 rounded-xl text-sm leading-relaxed whitespace-pre-wrap",
                  msg.role === 'user' 
                    ? "bg-black text-white inline-block text-left" 
                    : "bg-gray-100 text-gray-900"
                )}>
                  {msg.content}
                </div>

                {/* Actions for assistant messages */}
                {msg.role === 'assistant' && msg.id !== '1' && (
                  <div className="flex items-center gap-1 mt-1">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-6 w-6"
                      onClick={() => handleCopy(msg.content)}
                    >
                      <Copy className="h-3 w-3 text-gray-400" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className={cn("h-6 w-6", msg.feedback === 'positive' && "text-green-500")}
                      onClick={() => handleFeedback(msg.id, 'positive')}
                    >
                      <ThumbsUp className="h-3 w-3" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className={cn("h-6 w-6", msg.feedback === 'negative' && "text-red-500")}
                      onClick={() => handleFeedback(msg.id, 'negative')}
                    >
                      <ThumbsDown className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {isTyping && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-lg bg-black flex items-center justify-center">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div className="bg-gray-100 px-4 py-3 rounded-xl">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Suggested questions */}
      {messages.length <= 2 && (
        <div className="px-4 pb-2">
          <div className="text-xs text-gray-500 mb-2 font-medium">Suggested questions:</div>
          <div className="flex flex-wrap gap-2">
            {suggestedQuestions.map((q, i) => (
              <button
                key={i}
                onClick={() => handleSend(q)}
                className="px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 rounded-full text-gray-700 transition-colors border border-gray-200"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="p-4 border-t-2 border-black flex gap-2 bg-gray-50 rounded-b-xl">
        <Input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend(input);
            }
          }}
          placeholder="Ask about the ontology..."
          className="flex-1 border-black"
        />
        <Button 
          onClick={() => handleSend(input)} 
          className="bg-black hover:bg-gray-800"
          disabled={!input.trim() || isTyping}
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </motion.div>
  );
}

// FAB Button Component
interface NewtonFABProps {
  onClick: () => void;
  hasUnread?: boolean;
}

export function NewtonFAB({ onClick, hasUnread }: NewtonFABProps) {
  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className="fixed bottom-6 right-6 w-14 h-14 rounded-2xl bg-black text-white text-xl font-bold shadow-lg flex items-center justify-center z-40 hover:bg-gray-800 transition-colors"
    >
      N
      {hasUnread && (
        <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-blue-500 border-2 border-white" />
      )}
    </motion.button>
  );
}

export default NewtonAssistant;
