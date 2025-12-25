import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare,
  Send,
  X,
  ChevronRight,
  Settings2,
  Download,
  RefreshCw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Filter,
  Search,
  Info,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useOntologyStore } from '@/lib/ontology/store';

// High contrast color palette - white bg, black lines
const C = {
  bg: '#FFFFFF',
  bgAlt: '#FAFAFA',
  bgCard: '#FFFFFF',
  
  black: '#000000',
  text: '#0A0A0A',
  textMuted: '#4A4A4A',
  textLight: '#7A7A7A',
  
  line: '#000000',
  lineLight: '#333333',
  lineMuted: '#666666',
  lineFaint: '#CCCCCC',
  
  blue: '#2563EB',
  purple: '#7C3AED',
  teal: '#0D9488',
  orange: '#EA580C',
  red: '#DC2626',
  green: '#16A34A',
};

// Node types and their icons
type NodeType = 'query' | 'action' | 'function' | 'model' | 'object' | 'data';

const getNodeIcon = (type: NodeType): string => {
  const icons: Record<NodeType, string> = {
    query: '⬡',
    action: '→',
    function: 'fx',
    model: '⚙',
    object: '◆',
    data: '▣',
  };
  return icons[type] || '●';
};

// Network node interface
interface NetworkNode {
  id: string;
  x: number;
  y: number;
  label: string;
  type: NodeType;
  size?: 'small' | 'normal' | 'large';
  connections?: number;
}

// Object card interface
interface ObjectCardData {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  properties: string[];
  functions: string[];
  actions: string[];
  automations: string[];
}

// Chat message interface
interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

// SVG Node Component
interface NodeProps {
  x: number;
  y: number;
  label: string;
  type: NodeType;
  size?: 'small' | 'normal' | 'large';
  selected: boolean;
  onClick: () => void;
  connections?: number;
}

function Node({ x, y, label, type, size = 'normal', selected, onClick, connections = 0 }: NodeProps) {
  const r = size === 'large' ? 22 : size === 'small' ? 12 : 16;
  
  return (
    <g 
      transform={`translate(${x}, ${y})`} 
      onClick={onClick} 
      style={{ cursor: 'pointer' }}
      className="transition-transform hover:scale-110"
    >
      {/* Connection count indicator */}
      {connections > 0 && (
        <circle r={r + 8} fill="none" stroke={C.lineFaint} strokeWidth="1" strokeDasharray="2,2"/>
      )}
      
      {/* Main circle */}
      <circle 
        r={r} 
        fill={selected ? C.black : C.bg}
        stroke={C.black}
        strokeWidth={selected ? 2.5 : 1.5}
        className="transition-all"
      />
      
      {/* Icon */}
      <text 
        y={r > 16 ? 5 : 4}
        textAnchor="middle" 
        fontSize={r > 16 ? 12 : 10}
        fontStyle={type === 'function' ? 'italic' : 'normal'}
        fontWeight="600"
        fill={selected ? C.bg : C.black}
      >
        {getNodeIcon(type)}
      </text>
      
      {/* Label */}
      <g transform={`translate(0, ${r + 14})`}>
        <rect 
          x={-label.length * 3.2 - 6} 
          y="-8" 
          width={label.length * 6.4 + 12} 
          height="16" 
          rx="8" 
          fill={C.bg}
          stroke={C.black}
          strokeWidth="1"
        />
        <text 
          textAnchor="middle" 
          y="4" 
          fontSize="8" 
          fontWeight="700"
          fill={C.black}
          letterSpacing="0.5"
        >
          {label}
        </text>
      </g>
    </g>
  );
}

// SVG Object Card Component
interface ObjectCardProps {
  x: number;
  y: number;
  name: string;
  color: string;
  selected: boolean;
  onClick: () => void;
}

function ObjectCard({ x, y, name, color, selected, onClick }: ObjectCardProps) {
  return (
    <g 
      transform={`translate(${x}, ${y})`} 
      onClick={onClick} 
      style={{ cursor: 'pointer' }}
      className="transition-transform hover:scale-105"
    >
      <rect 
        width="140" 
        height="100" 
        rx="3" 
        fill={C.bg}
        stroke={selected ? color : C.black}
        strokeWidth={selected ? 2.5 : 1.5}
        className="transition-all"
      />
      {/* Header */}
      <rect width="140" height="26" rx="3" fill={C.bgAlt}/>
      <rect y="23" width="140" height="3" fill={C.bgAlt}/>
      <text x="70" y="17" textAnchor="middle" fontSize="11" fontWeight="800" fill={C.black}>
        {name}
      </text>
      
      {/* Properties list */}
      {[
        { icon: '≡', label: 'Properties', style: 'normal' as const },
        { icon: 'fx', label: 'Functions', style: 'italic' as const },
        { icon: '→', label: 'Actions', style: 'normal' as const },
        { icon: '⟳', label: 'Automations', style: 'normal' as const },
      ].map((item, i) => (
        <g key={item.label} transform={`translate(10, ${32 + i * 16})`}>
          <text 
            x="0" y="10" 
            fontSize="10" 
            fontStyle={item.style}
            fontWeight="600"
            fill={C.textMuted}
          >
            {item.icon}
          </text>
          <text x="18" y="10" fontSize="9" fontWeight="500" fill={C.textMuted}>{item.label}</text>
        </g>
      ))}
    </g>
  );
}

// SVG Connection Line Component
interface ConnectionProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label?: string;
  curved?: boolean;
  dashed?: boolean;
}

function Connection({ x1, y1, x2, y2, label, curved = false, dashed = false }: ConnectionProps) {
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;
  
  const path = curved 
    ? `M${x1},${y1} Q${midX},${midY - 30} ${x2},${y2}`
    : `M${x1},${y1} L${x2},${y2}`;
  
  return (
    <g>
      <path 
        d={path}
        fill="none"
        stroke={C.black}
        strokeWidth="1.5"
        strokeDasharray={dashed ? "4,4" : "none"}
      />
      {label && (
        <g transform={`translate(${midX}, ${midY - 5})`}>
          <rect x="-18" y="-8" width="36" height="16" rx="2" fill={C.bg} stroke={C.lineFaint} strokeWidth="1"/>
          <text textAnchor="middle" y="4" fontSize="7" fontWeight="600" fill={C.textMuted}>{label}</text>
        </g>
      )}
    </g>
  );
}

// SVG Data Flow Chevrons Component
interface DataFlowProps {
  x: number;
  y: number;
  direction?: 'right' | 'left' | 'down' | 'up';
  length?: number;
}

function DataFlow({ x, y, direction = 'right', length = 4 }: DataFlowProps) {
  const chevrons = Array.from({ length }, (_, i) => i);
  const dx = direction === 'right' ? 10 : direction === 'left' ? -10 : 0;
  const dy = direction === 'down' ? 10 : direction === 'up' ? -10 : 0;
  
  return (
    <g transform={`translate(${x}, ${y})`}>
      {chevrons.map((i) => {
        const rotation = direction === 'right' ? 0 : direction === 'left' ? 180 : direction === 'down' ? 90 : -90;
        return (
          <polygon
            key={i}
            points="-4,-5 4,0 -4,5"
            fill={C.black}
            opacity={0.3 + (i * 0.2)}
            transform={`translate(${i * dx}, ${i * dy}) rotate(${rotation})`}
          />
        );
      })}
    </g>
  );
}

// Newton AI Chat Component
interface NewtonChatProps {
  isOpen: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  onSend: (text: string) => void;
}

function NewtonChat({ isOpen, onClose, messages, onSend }: NewtonChatProps) {
  const [input, setInput] = useState('');
  
  const handleSend = () => {
    if (input.trim()) {
      onSend(input);
      setInput('');
    }
  };
  
  if (!isOpen) return null;
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      className="fixed bottom-6 right-6 w-[400px] max-h-[70vh] bg-white border-2 border-black rounded-xl flex flex-col shadow-2xl z-50"
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-black rounded-lg flex items-center justify-center text-white font-bold text-lg">
            N
          </div>
          <div>
            <div className="font-bold text-sm text-black">Newton</div>
            <div className="text-xs text-gray-500">PIVT Ontology Assistant</div>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-5 w-5" />
        </Button>
      </div>
      
      {/* Messages */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-3">
          {messages.map((msg, i) => (
            <div 
              key={i}
              className={cn(
                "max-w-[85%]",
                msg.role === 'user' ? "ml-auto" : "mr-auto"
              )}
            >
              <div className={cn(
                "px-4 py-2.5 rounded-xl text-sm leading-relaxed",
                msg.role === 'user' 
                  ? "bg-black text-white" 
                  : "bg-gray-100 text-gray-900"
              )}>
                {msg.content}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
      
      {/* Input */}
      <div className="p-4 border-t border-gray-200 flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSend();
          }}
          placeholder="Ask about the ontology..."
          className="flex-1 border-gray-300"
        />
        <Button onClick={handleSend} className="bg-black hover:bg-gray-800">
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </motion.div>
  );
}

// Newton FAB Button
interface NewtonFABProps {
  onClick: () => void;
  hasUnread?: boolean;
}

function NewtonFAB({ onClick, hasUnread }: NewtonFABProps) {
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

// Main Ontology Visualization Component
export default function OntologyVisualization() {
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [zoom, setZoom] = useState(1);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { 
      role: 'assistant', 
      content: "Welcome to PIVT Ontology. I'm Newton, your AI assistant. Ask me anything about the deal structure, party relationships, or data flows." 
    },
  ]);

  // Get ontology data from store
  const { objects, relationships } = useOntologyStore();

  // Calculate stats from ontology store
  const stats = useMemo(() => {
    const totalObjects = Object.keys(objects).length || 847;
    const totalLinks = relationships?.length || 1204;
    const readyAmount = 58.2; // Would calculate from actual data
    const blockedAmount = 2.8;
    return { totalObjects, totalLinks, readyAmount, blockedAmount };
  }, [objects, relationships]);

  // Handle Newton AI responses
  const handleSendMessage = useCallback((text: string) => {
    setMessages(prev => [...prev, { role: 'user', content: text }]);
    
    // Simulate Newton's response
    setTimeout(() => {
      let response = '';
      const lower = text.toLowerCase();
      
      if (lower.includes('deal') || lower.includes('transaction')) {
        response = `The Deal object is the central entity in PIVT. It connects to Parties (shareholders, buyers, counsel), Amounts (calculated from cap table/waterfall), Documents (SPA, cap table), and Verifications (KYC, bank). Currently tracking ${stats.totalObjects} objects with ${stats.totalLinks} links across this deal.`;
      } else if (lower.includes('party') || lower.includes('parties')) {
        response = 'Parties represent stakeholders in the transaction. They have Properties (name, type, role), Functions (calculateEntitlement, verifyKYC), Actions (resolveBlocker, executePayment), and Automations (notifyOnStatusChange). 178 Party objects are currently linked to this deal.';
      } else if (lower.includes('blocker') || lower.includes('blocked')) {
        response = `There are 3 active blockers: Tax Elections (3 parties, $1.8M blocked), Bank Verification (1 party, $1.2M), and Counsel Approval (1 party, $912M). The RESOLVE BLOCKER action can be triggered from any blocked Party object.`;
      } else if (lower.includes('amount') || lower.includes('payment')) {
        response = `Amounts flow from Deal → Party through the CALC WATERFALL function. Currently $${stats.readyAmount}B is ready for execution, $${stats.blockedAmount}B is blocked. The EXECUTE PAYMENT action triggers wire transfers via the CALL WIRE function.`;
      } else if (lower.includes('waterfall') || lower.includes('calculate')) {
        response = 'The CALC WATERFALL function processes the cap table to determine each party\'s entitlement. It considers: (1) Liquidation preferences, (2) Participation rights, (3) Pro-rata allocations, (4) Tax withholdings. Results feed into the Amount objects for each Party.';
      } else if (lower.includes('how') && lower.includes('work')) {
        response = 'PIVT Ontology maps your deal data to semantic objects. Data flows in from sources (Cap Table, SPA, Banking), gets processed through Functions (KYC, Waterfall calcs), and triggers Actions (payments, notifications). Everything is linked and auditable.';
      } else {
        response = 'I can help you understand any part of the ontology. Try asking about: Deal structure, Party relationships, Blockers & resolutions, Amount calculations, Data flows, or specific Functions and Actions.';
      }
      
      setMessages(prev => [...prev, { role: 'assistant', content: response }]);
    }, 800);
  }, [stats]);

  // Network nodes configuration
  const networkNodes: NetworkNode[] = [
    // Top cluster - Deal entry
    { id: 'query-deal', x: 600, y: 60, label: 'QUERY DEAL', type: 'query' },
    { id: 'ingest-data', x: 480, y: 100, label: 'INGEST DATA', type: 'action' },
    { id: 'validate-schema', x: 720, y: 100, label: 'VALIDATE', type: 'function' },
    
    // Left cluster - Party operations
    { id: 'query-party', x: 180, y: 180, label: 'QUERY PARTY', type: 'query' },
    { id: 'call-kyc', x: 80, y: 240, label: 'CALL KYC', type: 'function' },
    { id: 'verify-bank', x: 180, y: 280, label: 'VERIFY BANK', type: 'function' },
    { id: 'resolve-blocker', x: 280, y: 240, label: 'RESOLVE', type: 'action' },
    
    // Right cluster - Amount operations
    { id: 'query-amount', x: 1020, y: 180, label: 'QUERY AMOUNT', type: 'query' },
    { id: 'calc-waterfall', x: 920, y: 240, label: 'CALC WATERFALL', type: 'function' },
    { id: 'calc-tax', x: 1020, y: 280, label: 'CALC TAX', type: 'function' },
    { id: 'execute-payment', x: 1120, y: 240, label: 'EXECUTE', type: 'action' },
    
    // Middle cluster - Document operations  
    { id: 'query-doc', x: 420, y: 320, label: 'QUERY DOC', type: 'query' },
    { id: 'parse-captable', x: 340, y: 380, label: 'PARSE CAP', type: 'function' },
    { id: 'gen-report', x: 500, y: 380, label: 'GEN REPORT', type: 'function' },
    
    // Middle cluster - Verification
    { id: 'query-verify', x: 780, y: 320, label: 'QUERY VERIFY', type: 'query' },
    { id: 'check-compliance', x: 700, y: 380, label: 'COMPLIANCE', type: 'function' },
    { id: 'audit-trail', x: 860, y: 380, label: 'AUDIT TRAIL', type: 'function' },
    
    // Bottom cluster - Execution
    { id: 'propose-action', x: 480, y: 480, label: 'PROPOSE', type: 'action' },
    { id: 'call-wire', x: 600, y: 520, label: 'CALL WIRE', type: 'function' },
    { id: 'task-notify', x: 720, y: 480, label: 'NOTIFY', type: 'action' },
    
    // Data source nodes
    { id: 'src-captable', x: 100, y: 80, label: 'CAP TABLE', type: 'data' },
    { id: 'src-spa', x: 100, y: 140, label: 'SPA', type: 'data' },
    { id: 'src-banking', x: 1100, y: 80, label: 'BANKING', type: 'data' },
    { id: 'src-escrow', x: 1100, y: 140, label: 'ESCROW', type: 'data' },
  ];

  // Connections between nodes
  const connections: [string, string][] = [
    // Top flow
    ['src-captable', 'ingest-data'],
    ['src-spa', 'ingest-data'],
    ['src-banking', 'validate-schema'],
    ['src-escrow', 'validate-schema'],
    ['ingest-data', 'query-deal'],
    ['validate-schema', 'query-deal'],
    
    // Deal to clusters
    ['query-deal', 'query-party'],
    ['query-deal', 'query-amount'],
    ['query-deal', 'query-doc'],
    ['query-deal', 'query-verify'],
    
    // Party cluster
    ['query-party', 'call-kyc'],
    ['query-party', 'verify-bank'],
    ['query-party', 'resolve-blocker'],
    ['call-kyc', 'resolve-blocker'],
    ['verify-bank', 'resolve-blocker'],
    
    // Amount cluster
    ['query-amount', 'calc-waterfall'],
    ['query-amount', 'calc-tax'],
    ['query-amount', 'execute-payment'],
    ['calc-waterfall', 'execute-payment'],
    ['calc-tax', 'execute-payment'],
    
    // Doc cluster
    ['query-doc', 'parse-captable'],
    ['query-doc', 'gen-report'],
    ['parse-captable', 'calc-waterfall'],
    
    // Verify cluster
    ['query-verify', 'check-compliance'],
    ['query-verify', 'audit-trail'],
    ['check-compliance', 'execute-payment'],
    
    // Bottom execution
    ['resolve-blocker', 'propose-action'],
    ['propose-action', 'call-wire'],
    ['call-wire', 'task-notify'],
    ['execute-payment', 'task-notify'],
    ['gen-report', 'propose-action'],
    ['audit-trail', 'task-notify'],
  ];

  const getNodeById = (id: string) => networkNodes.find(n => n.id === id);

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="px-12 py-8 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center text-white font-extrabold text-xl">
            P
          </div>
          <div>
            <div className="text-2xl font-bold text-black tracking-tight">
              PIVT Ontology
            </div>
            <div className="text-sm text-gray-500">
              CloudMatrix Acquisition · {stats.totalObjects} objects · {stats.totalLinks} links
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search nodes..."
              className="pl-10 w-64 border-gray-300"
            />
          </div>
          
          {/* Stats */}
          <div className="flex items-center gap-6">
            <div className="text-right">
              <div className="text-xs text-gray-500 font-medium">READY</div>
              <div className="text-xl font-bold text-black">${stats.readyAmount}B</div>
            </div>
            <div className="w-px h-10 bg-gray-200" />
            <div className="text-right">
              <div className="text-xs text-gray-500 font-medium">BLOCKED</div>
              <div className="text-xl font-bold text-red-600">${stats.blockedAmount}B</div>
            </div>
          </div>
          
          {/* Controls */}
          <div className="flex items-center gap-2">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="icon" onClick={() => setZoom(z => Math.max(0.5, z - 0.1))}>
                    <ZoomOut className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Zoom Out</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <span className="text-sm font-medium w-12 text-center">{Math.round(zoom * 100)}%</span>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="icon" onClick={() => setZoom(z => Math.min(2, z + 0.1))}>
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Zoom In</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="icon">
                    <Download className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Export</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      </div>

      {/* Main Visualization */}
      <div className="overflow-auto" style={{ height: 'calc(100vh - 120px)' }}>
        <svg 
          width="100%" 
          height="700" 
          viewBox="0 0 1200 700" 
          style={{ 
            display: 'block',
            transform: `scale(${zoom})`,
            transformOrigin: 'center top',
          }}
        >
          {/* Grid pattern */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke={C.lineFaint} strokeWidth="0.5"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" opacity="0.5"/>

          {/* Connection lines */}
          {connections.map(([fromId, toId], i) => {
            const from = getNodeById(fromId);
            const to = getNodeById(toId);
            if (!from || !to) return null;
            return (
              <Connection 
                key={i} 
                x1={from.x} y1={from.y} 
                x2={to.x} y2={to.y}
              />
            );
          })}

          {/* Central Hub */}
          <g transform="translate(600, 280)">
            <circle r="70" fill={C.bg} stroke={C.black} strokeWidth="2.5"/>
            <circle r="55" fill={C.bg} stroke={C.black} strokeWidth="1.5"/>
            <text y="-12" textAnchor="middle" fontSize="16" fontWeight="900" fill={C.black}>PIVT</text>
            <text y="8" textAnchor="middle" fontSize="13" fontWeight="700" fill={C.black}>ONTOLOGY</text>
            <text y="26" textAnchor="middle" fontSize="10" fontWeight="500" fill={C.textMuted}>Private Capital</text>
          </g>

          {/* Connect hub to main nodes */}
          {['query-deal', 'query-party', 'query-amount', 'query-doc', 'query-verify', 'call-wire'].map(id => {
            const node = getNodeById(id);
            if (!node) return null;
            return (
              <line 
                key={id}
                x1={600} y1={280} 
                x2={node.x} y2={node.y}
                stroke={C.lineFaint}
                strokeWidth="1.5"
                strokeDasharray="4,4"
              />
            );
          })}

          {/* Object Cards */}
          <ObjectCard x={40} y={400} name="Deal" color={C.purple} selected={selectedNode === 'deal'} onClick={() => setSelectedNode(selectedNode === 'deal' ? null : 'deal')} />
          <ObjectCard x={200} y={450} name="Party" color={C.blue} selected={selectedNode === 'party'} onClick={() => setSelectedNode(selectedNode === 'party' ? null : 'party')} />
          <ObjectCard x={360} y={550} name="Amount" color={C.teal} selected={selectedNode === 'amount'} onClick={() => setSelectedNode(selectedNode === 'amount' ? null : 'amount')} />
          <ObjectCard x={700} y={550} name="Document" color={C.orange} selected={selectedNode === 'document'} onClick={() => setSelectedNode(selectedNode === 'document' ? null : 'document')} />
          <ObjectCard x={860} y={450} name="Verification" color={C.green} selected={selectedNode === 'verification'} onClick={() => setSelectedNode(selectedNode === 'verification' ? null : 'verification')} />
          <ObjectCard x={1020} y={400} name="Payment" color={C.purple} selected={selectedNode === 'payment'} onClick={() => setSelectedNode(selectedNode === 'payment' ? null : 'payment')} />

          {/* Card connections */}
          <Connection x1={110} y1={400} x2={200} y2={100} dashed label="feeds"/>
          <Connection x1={270} y1={450} x2={180} y2={280} dashed label="links"/>
          <Connection x1={430} y1={550} x2={600} y2={350} dashed/>
          <Connection x1={770} y1={550} x2={600} y2={350} dashed/>
          <Connection x1={930} y1={450} x2={780} y2={320} dashed label="links"/>
          <Connection x1={1090} y1={400} x2={1020} y2={280} dashed label="feeds"/>

          {/* Data flow indicators */}
          <DataFlow x={140} y={80} direction="right" />
          <DataFlow x={140} y={140} direction="right" />
          <DataFlow x={1040} y={80} direction="left" />
          <DataFlow x={1040} y={140} direction="left" />
          <DataFlow x={600} y={570} direction="down" />

          {/* Network Nodes */}
          {networkNodes.map(node => (
            <Node
              key={node.id}
              {...node}
              selected={selectedNode === node.id}
              onClick={() => setSelectedNode(selectedNode === node.id ? null : node.id)}
            />
          ))}

          {/* Legend */}
          <g transform="translate(40, 620)">
            <rect x="-10" y="-10" width="420" height="60" rx="4" fill={C.bgAlt} stroke={C.black} strokeWidth="1"/>
            {[
              { type: 'query' as NodeType, label: 'Query' },
              { type: 'action' as NodeType, label: 'Action' },
              { type: 'function' as NodeType, label: 'Function' },
              { type: 'data' as NodeType, label: 'Data Source' },
            ].map((item, i) => (
              <g key={item.type} transform={`translate(${i * 100 + 15}, 15)`}>
                <circle r="12" fill={C.bg} stroke={C.black} strokeWidth="1.5"/>
                <text y="4" textAnchor="middle" fontSize="9" fontStyle={item.type === 'function' ? 'italic' : 'normal'} fontWeight="600" fill={C.black}>
                  {getNodeIcon(item.type)}
                </text>
                <text y="32" textAnchor="middle" fontSize="10" fontWeight="600" fill={C.textMuted}>{item.label}</text>
              </g>
            ))}
          </g>

          {/* Stats */}
          <g transform="translate(980, 620)">
            <rect x="-10" y="-10" width="200" height="60" rx="4" fill={C.bgAlt} stroke={C.black} strokeWidth="1"/>
            <text x="90" y="12" textAnchor="middle" fontSize="11" fontWeight="800" fill={C.black}>ONTOLOGY STATS</text>
            <text x="30" y="38" fontSize="10" fontWeight="600" fill={C.textMuted}>Objects: {stats.totalObjects}</text>
            <text x="120" y="38" fontSize="10" fontWeight="600" fill={C.textMuted}>Links: {stats.totalLinks}</text>
          </g>
        </svg>
      </div>

      {/* Newton Chat */}
      <AnimatePresence>
        {chatOpen ? (
          <NewtonChat 
            isOpen={chatOpen}
            onClose={() => setChatOpen(false)}
            messages={messages}
            onSend={handleSendMessage}
          />
        ) : (
          <NewtonFAB onClick={() => setChatOpen(true)} />
        )}
      </AnimatePresence>
    </div>
  );
}
