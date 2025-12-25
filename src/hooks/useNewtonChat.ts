import { useState, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';

export interface ChatMessage {
  id: string;
  role: 'user' | 'newton';
  content: string;
  timestamp: Date;
  type?: 'text' | 'table' | 'chart' | 'action' | 'document' | 'notification';
  data?: any;
  sources?: { label: string; page?: number; link?: string }[];
  actions?: { label: string; action: string; variant?: 'default' | 'destructive' }[];
}

export interface NewtonContext {
  page: string;
  entity?: string;
  entityType?: string;
}

const pageSuggestions: Record<string, string[]> = {
  '/operations/credit/covenants': [
    'Show borrowers approaching breach',
    'Generate IC memo for selected borrower',
    'Run stress test on portfolio',
    'Compare covenant trends across borrowers',
  ],
  '/operations/credit/borrowing': [
    'Explain why debtor was ineligible',
    'What drove BBC change this month?',
    'Show concentration risk analysis',
    'Identify potential fraud indicators',
  ],
  '/operations/credit/drawdowns': [
    'Summarize pending requests',
    'Flag high-risk drawdowns',
    'Check wire instruction history',
    'Show approval bottlenecks',
  ],
  '/operations/treasury': [
    'Which LPs typically fund late?',
    'Model IRR impact of delay',
    'Show clean-down deadline status',
    'Preview next capital call',
  ],
  '/operations/command': [
    'Show system health overview',
    'List pending autonomous actions',
    'Review recent alerts',
    'Generate daily summary',
  ],
};

const pageContextNames: Record<string, string> = {
  '/operations/credit/covenants': 'Covenant Monitor',
  '/operations/credit/borrowing': 'Borrowing Base',
  '/operations/credit/drawdowns': 'Drawdown Center',
  '/operations/treasury': 'Treasury Orchestration',
  '/operations/command': 'Command Center',
  '/deals': 'Deal Management',
  '/payments': 'Payment Execution',
};

const mockResponses: Record<string, Partial<ChatMessage>> = {
  'covenant headroom': {
    type: 'table',
    content: 'Here\'s the covenant headroom analysis:',
    data: {
      title: 'Covenant Headroom Summary',
      rows: [
        { metric: 'Leverage Ratio', current: '3.72x', limit: '4.00x', headroom: '0.28x', status: 'compliant' },
        { metric: 'DSCR', current: '1.41x', limit: '1.25x', headroom: '0.16x', status: 'warning' },
        { metric: 'Liquidity', current: '$7.2M', limit: '$5.0M', headroom: '$2.2M', status: 'compliant' },
        { metric: 'Fixed Charge', current: '1.08x', limit: '1.10x', headroom: '-0.02x', status: 'breach' },
      ],
      warning: 'DSCR trending down (-0.08x QoQ)',
    },
    sources: [{ label: 'Q3 Compliance Certificate', page: 3, link: '/documents/compliance-cert-q3' }],
    actions: [
      { label: 'View Full Report', action: 'view_report' },
      { label: 'Add to IC Memo', action: 'add_to_memo' },
    ],
  },
  'waiver letter': {
    type: 'document',
    content: 'I\'ve generated a waiver letter draft:',
    data: {
      title: 'Covenant Waiver Letter',
      borrower: 'TechFlow Systems',
      covenant: 'Fixed Charge Coverage',
      period: 'Q4 2024',
      status: 'Draft Ready',
    },
    actions: [
      { label: 'Preview PDF', action: 'preview_pdf' },
      { label: 'Edit Terms', action: 'edit_terms' },
      { label: 'Send for Approval', action: 'send_approval' },
    ],
  },
  'stress test': {
    type: 'table',
    content: 'Stress test results for the portfolio:',
    data: {
      title: 'Portfolio Stress Test',
      scenario: 'SOFR +200bps',
      rows: [
        { borrower: 'TechFlow Systems', currentDSCR: '1.41x', stressedDSCR: '1.18x', impact: 'Breach' },
        { borrower: 'Coastal Logistics', currentDSCR: '1.31x', stressedDSCR: '1.08x', impact: 'Breach' },
        { borrower: 'RetailCo Holdings', currentDSCR: '1.08x', stressedDSCR: '0.89x', impact: 'Severe' },
      ],
      summary: '3 of 15 borrowers would breach under this scenario',
    },
    sources: [{ label: 'Stress Model v2.1', link: '/models/stress-test' }],
  },
  'pending requests': {
    type: 'table',
    content: 'Here\'s a summary of pending drawdown requests:',
    data: {
      title: 'Pending Drawdowns',
      rows: [
        { borrower: 'TechFlow Systems', amount: '$2,500,000', risk: 72, status: 'Verifying', age: '2h' },
        { borrower: 'Coastal Logistics', amount: '$1,800,000', risk: 45, status: 'Submitted', age: '4h' },
        { borrower: 'GreenTech Solutions', amount: '$3,200,000', risk: 28, status: 'Compliance', age: '1d' },
      ],
      totalPending: '$7,500,000',
    },
    actions: [
      { label: 'View All', action: 'view_drawdowns' },
      { label: 'Prioritize High Risk', action: 'filter_high_risk' },
    ],
  },
  'late lps': {
    type: 'action',
    content: 'Based on historical data, these LPs typically fund late:',
    data: {
      title: 'Late Funding Risk',
      lps: [
        { name: 'Acme Family Office', avgDays: 8.2, commitment: '$1.5M', riskLevel: 'high' },
        { name: 'Regional Pension Fund', avgDays: 5.1, commitment: '$4.0M', riskLevel: 'medium' },
        { name: 'University Endowment', avgDays: 4.8, commitment: '$2.5M', riskLevel: 'medium' },
      ],
      recommendation: 'Consider sending early reminders to these LPs',
    },
    actions: [
      { label: 'Send Early Reminders', action: 'send_reminders' },
      { label: 'View Full History', action: 'view_history' },
    ],
  },
};

export function useNewtonChat() {
  const location = useLocation();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [typingStatus, setTypingStatus] = useState('');
  const [notifications, setNotifications] = useState(3);
  const [selectedEntity, setSelectedEntity] = useState<string | undefined>('TechFlow Systems');

  const context: NewtonContext = useMemo(() => ({
    page: pageContextNames[location.pathname] || 'Dashboard',
    entity: selectedEntity,
    entityType: selectedEntity ? 'Borrower' : undefined,
  }), [location.pathname, selectedEntity]);

  const suggestions = useMemo(() => {
    return pageSuggestions[location.pathname] || [
      'Show portfolio summary',
      'Review recent activity',
      'Generate executive report',
      'Check system status',
    ];
  }, [location.pathname]);

  const sendMessage = useCallback(async (content: string) => {
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content,
      timestamp: new Date(),
      type: 'text',
    };

    setMessages(prev => [...prev, userMessage]);
    setIsTyping(true);
    setTypingStatus('Analyzing your request...');

    // Simulate processing
    await new Promise(r => setTimeout(r, 500));
    setTypingStatus('Querying ontology...');
    await new Promise(r => setTimeout(r, 700));
    setTypingStatus('Generating response...');
    await new Promise(r => setTimeout(r, 600));

    // Find matching mock response
    const lowerContent = content.toLowerCase();
    let response: Partial<ChatMessage> = {
      type: 'text',
      content: `I understand you're asking about "${content}". Let me analyze the available data and provide insights relevant to your ${context.page} context.`,
    };

    for (const [key, mockResponse] of Object.entries(mockResponses)) {
      if (lowerContent.includes(key)) {
        response = mockResponse;
        break;
      }
    }

    const newtonMessage: ChatMessage = {
      id: `newton-${Date.now()}`,
      role: 'newton',
      timestamp: new Date(),
      ...response,
    } as ChatMessage;

    setMessages(prev => [...prev, newtonMessage]);
    setIsTyping(false);
    setTypingStatus('');
  }, [context.page]);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  const dismissNotifications = useCallback(() => {
    setNotifications(0);
  }, []);

  return {
    messages,
    isOpen,
    setIsOpen,
    isTyping,
    typingStatus,
    notifications,
    context,
    suggestions,
    selectedEntity,
    setSelectedEntity,
    sendMessage,
    clearMessages,
    dismissNotifications,
  };
}
