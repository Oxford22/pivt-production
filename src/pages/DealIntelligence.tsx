/**
 * Deal Intelligence Page - Apple Design Philosophy
 * 
 * Core Principles:
 * 1. CLARITY - Every pixel serves a purpose
 * 2. DEFERENCE - Content is the interface
 * 3. DEPTH - Meaningful transitions and hierarchy
 * 
 * Visual Rules:
 * - White background, black text, minimal color
 * - SF Pro-like typography (Inter)
 * - Generous whitespace
 * - Subtle shadows, no borders
 * - Smooth 0.3s transitions
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AppLayout } from '@/components/AppLayout';
import {
  ArrowLeft,
  Search,
  X,
  ChevronRight,
  Check,
  AlertCircle,
  FileText,
  Users,
  DollarSign,
  Building2,
  Clock,
  TrendingUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Import ontology store
import {
  useDealOntologyStore,
  type PartyNode,
  type DocumentNode,
  type MoneyNode,
  type DiscrepancyNode,
} from '@/lib/pivt-ontology/deal-ontology-store';
import { formatCurrency } from '@/lib/pivt-ontology/deal-ontology-builder';
import { initializeSampleData, isOntologyEmpty } from '@/lib/pivt-ontology/sample-deal-data';

// ============================================================================
// APPLE DESIGN TOKENS
// ============================================================================
const APPLE = {
  // Typography
  font: {
    display: 'text-[56px] font-semibold tracking-tight leading-tight',
    title: 'text-[32px] font-semibold tracking-tight',
    headline: 'text-[22px] font-semibold',
    body: 'text-[17px] font-normal',
    callout: 'text-[15px] font-normal',
    caption: 'text-[13px] font-normal',
    footnote: 'text-[11px] font-medium uppercase tracking-wider',
  },
  // Colors - Minimal palette
  color: {
    label: '#1D1D1F',           // Primary text
    secondaryLabel: '#86868B',  // Secondary text
    tertiaryLabel: '#AEAEB2',   // Tertiary text
    background: '#FFFFFF',
    secondaryBg: '#F5F5F7',
    separator: '#E8E8ED',
    blue: '#0071E3',
    green: '#34C759',
    orange: '#FF9500',
    red: '#FF3B30',
    purple: '#AF52DE',
  },
  // Shadows
  shadow: {
    sm: '0 1px 3px rgba(0,0,0,0.08)',
    md: '0 4px 12px rgba(0,0,0,0.08)',
    lg: '0 8px 24px rgba(0,0,0,0.12)',
  },
  // Radius
  radius: {
    sm: '8px',
    md: '12px',
    lg: '20px',
    xl: '28px',
  },
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================
function formatCompactCurrency(value: number): string {
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(1)}B`;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value.toFixed(0)}`;
}

// ============================================================================
// TAB NAVIGATION
// ============================================================================
type TabId = 'overview' | 'parties' | 'documents' | 'payments' | 'issues';

interface Tab {
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
  hasAlert?: boolean;
}

function TabBar({ 
  tabs, 
  activeTab, 
  onTabChange 
}: { 
  tabs: Tab[]; 
  activeTab: TabId; 
  onTabChange: (id: TabId) => void;
}) {
  return (
    <div className="flex items-center gap-1 p-1 rounded-full" style={{ backgroundColor: APPLE.color.secondaryBg }}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "relative flex items-center gap-2 px-5 py-2.5 rounded-full transition-all duration-300",
              isActive ? "bg-white shadow-sm" : "hover:bg-white/50"
            )}
          >
            <Icon 
              className="w-4 h-4" 
              style={{ color: isActive ? APPLE.color.blue : APPLE.color.secondaryLabel }} 
            />
            <span 
              className={APPLE.font.callout}
              style={{ color: isActive ? APPLE.color.label : APPLE.color.secondaryLabel }}
            >
              {tab.label}
            </span>
            {tab.count !== undefined && tab.count > 0 && (
              <span 
                className="ml-1 px-2 py-0.5 rounded-full text-[11px] font-medium"
                style={{ 
                  backgroundColor: tab.hasAlert ? APPLE.color.red : APPLE.color.secondaryBg,
                  color: tab.hasAlert ? 'white' : APPLE.color.secondaryLabel,
                }}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ============================================================================
// SEARCH BAR
// ============================================================================
function SearchBar({ 
  value, 
  onChange, 
  placeholder = "Search..." 
}: { 
  value: string; 
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div 
      className="flex items-center gap-3 px-4 py-3 rounded-xl"
      style={{ backgroundColor: APPLE.color.secondaryBg }}
    >
      <Search className="w-4 h-4" style={{ color: APPLE.color.secondaryLabel }} />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(
          "flex-1 bg-transparent outline-none",
          APPLE.font.body
        )}
        style={{ color: APPLE.color.label }}
      />
      {value && (
        <button 
          onClick={() => onChange('')}
          className="p-1 rounded-full hover:bg-black/5"
        >
          <X className="w-4 h-4" style={{ color: APPLE.color.secondaryLabel }} />
        </button>
      )}
    </div>
  );
}

// ============================================================================
// STAT CARD
// ============================================================================
function StatCard({ 
  label, 
  value, 
  subvalue,
  trend,
  color = APPLE.color.label,
}: { 
  label: string; 
  value: string;
  subvalue?: string;
  trend?: 'up' | 'down' | 'neutral';
  color?: string;
}) {
  return (
    <div className="flex flex-col">
      <span className={APPLE.font.footnote} style={{ color: APPLE.color.secondaryLabel }}>
        {label}
      </span>
      <span className={cn(APPLE.font.title, "mt-1")} style={{ color }}>
        {value}
      </span>
      {subvalue && (
        <span className={cn(APPLE.font.caption, "mt-0.5")} style={{ color: APPLE.color.tertiaryLabel }}>
          {subvalue}
        </span>
      )}
    </div>
  );
}

// ============================================================================
// LIST ROW
// ============================================================================
interface ListRowProps {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  value?: string;
  valueColor?: string;
  status?: 'success' | 'warning' | 'error' | 'pending';
  onClick?: () => void;
  showChevron?: boolean;
}

function ListRow({ 
  icon, 
  title, 
  subtitle, 
  value, 
  valueColor,
  status,
  onClick,
  showChevron = true,
}: ListRowProps) {
  const statusColors = {
    success: APPLE.color.green,
    warning: APPLE.color.orange,
    error: APPLE.color.red,
    pending: APPLE.color.secondaryLabel,
  };

  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        "w-full flex items-center gap-4 px-4 py-4 text-left transition-colors duration-200",
        onClick && "hover:bg-black/[0.02] active:bg-black/[0.04]"
      )}
    >
      {icon && (
        <div className="flex-shrink-0">
          {icon}
        </div>
      )}
      
      <div className="flex-1 min-w-0">
        <div className={cn(APPLE.font.body, "truncate")} style={{ color: APPLE.color.label }}>
          {title}
        </div>
        {subtitle && (
          <div className={cn(APPLE.font.caption, "truncate mt-0.5")} style={{ color: APPLE.color.secondaryLabel }}>
            {subtitle}
          </div>
        )}
      </div>
      
      <div className="flex items-center gap-2 flex-shrink-0">
        {status && (
          <div 
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: statusColors[status] }}
          />
        )}
        {value && (
          <span 
            className={APPLE.font.body}
            style={{ color: valueColor || APPLE.color.secondaryLabel }}
          >
            {value}
          </span>
        )}
        {onClick && showChevron && (
          <ChevronRight className="w-4 h-4" style={{ color: APPLE.color.tertiaryLabel }} />
        )}
      </div>
    </button>
  );
}

// ============================================================================
// SECTION
// ============================================================================
function Section({ 
  title, 
  children,
  action,
}: { 
  title?: string; 
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-8">
      {title && (
        <div className="flex items-center justify-between mb-3 px-4">
          <h2 className={APPLE.font.footnote} style={{ color: APPLE.color.secondaryLabel }}>
            {title}
          </h2>
          {action}
        </div>
      )}
      <div 
        className="rounded-2xl overflow-hidden divide-y"
        style={{ 
          backgroundColor: APPLE.color.background,
          boxShadow: APPLE.shadow.sm,
          borderColor: APPLE.color.separator,
        }}
      >
        {children}
      </div>
    </div>
  );
}

// ============================================================================
// DETAIL SHEET
// ============================================================================
interface DetailSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}

function DetailSheet({ isOpen, onClose, title, subtitle, children, actions }: DetailSheetProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
            onClick={onClose}
          />
          
          {/* Sheet */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white z-50 shadow-2xl"
          >
            {/* Header */}
            <div className="sticky top-0 bg-white/90 backdrop-blur-xl border-b" style={{ borderColor: APPLE.color.separator }}>
              <div className="flex items-center justify-between p-4">
                <button
                  onClick={onClose}
                  className="p-2 -ml-2 rounded-full hover:bg-black/5 transition-colors"
                >
                  <X className="w-5 h-5" style={{ color: APPLE.color.secondaryLabel }} />
                </button>
                {actions}
              </div>
              <div className="px-4 pb-4">
                <h2 className={APPLE.font.title} style={{ color: APPLE.color.label }}>
                  {title}
                </h2>
                {subtitle && (
                  <p className={cn(APPLE.font.body, "mt-1")} style={{ color: APPLE.color.secondaryLabel }}>
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
            
            {/* Content */}
            <div className="p-4 overflow-y-auto" style={{ height: 'calc(100% - 120px)' }}>
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ============================================================================
// OVERVIEW TAB
// ============================================================================
function OverviewTab({ 
  deal,
  parties,
  documents,
  payments,
  issues,
  readyAmount,
  blockedAmount,
  onSelectParty,
  onSelectDocument,
  onSelectPayment,
  onSelectIssue,
}: {
  deal: { name: string; value: number; peScore?: number } | null;
  parties: PartyNode[];
  documents: DocumentNode[];
  payments: MoneyNode[];
  issues: DiscrepancyNode[];
  readyAmount: number;
  blockedAmount: number;
  onSelectParty: (party: PartyNode) => void;
  onSelectDocument: (doc: DocumentNode) => void;
  onSelectPayment: (payment: MoneyNode) => void;
  onSelectIssue: (issue: DiscrepancyNode) => void;
}) {
  const totalAmount = deal?.value || readyAmount + blockedAmount;
  const readyPercent = totalAmount > 0 ? Math.round((readyAmount / totalAmount) * 100) : 0;
  
  return (
    <div className="space-y-8">
      {/* Hero Stats */}
      <div className="px-4">
        <div className="grid grid-cols-3 gap-8">
          <StatCard 
            label="DEAL VALUE" 
            value={formatCompactCurrency(totalAmount)}
          />
          <StatCard 
            label="READY TO CLOSE" 
            value={`${readyPercent}%`}
            subvalue={formatCompactCurrency(readyAmount)}
            color={APPLE.color.green}
          />
          <StatCard 
            label="BLOCKED" 
            value={formatCompactCurrency(blockedAmount)}
            color={blockedAmount > 0 ? APPLE.color.red : APPLE.color.secondaryLabel}
          />
        </div>
      </div>
      
      {/* Progress Bar */}
      <div className="px-4">
        <div 
          className="h-2 rounded-full overflow-hidden"
          style={{ backgroundColor: APPLE.color.secondaryBg }}
        >
          <div 
            className="h-full rounded-full transition-all duration-500"
            style={{ 
              width: `${readyPercent}%`,
              backgroundColor: APPLE.color.green,
            }}
          />
        </div>
      </div>
      
      {/* Issues (if any) */}
      {issues.length > 0 && (
        <Section title="REQUIRES ATTENTION">
          {issues.slice(0, 3).map((issue) => (
            <ListRow
              key={issue.id}
              icon={
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: `${APPLE.color.red}15` }}
                >
                  <AlertCircle className="w-5 h-5" style={{ color: APPLE.color.red }} />
                </div>
              }
              title={`${issue.field} Mismatch`}
              subtitle={`${issue.sourceDoc1} vs ${issue.sourceDoc2}`}
              status="error"
              onClick={() => onSelectIssue(issue)}
            />
          ))}
        </Section>
      )}
      
      {/* Key Parties */}
      <Section title="KEY PARTIES">
        {parties.slice(0, 4).map((party) => (
          <ListRow
            key={party.id}
            icon={
              <div 
                className="w-10 h-10 rounded-full flex items-center justify-center"
                style={{ backgroundColor: `${APPLE.color.purple}15` }}
              >
                <span className="text-sm font-semibold" style={{ color: APPLE.color.purple }}>
                  {party.name.charAt(0)}
                </span>
              </div>
            }
            title={party.name}
            subtitle={party.role.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
            status={party.verified ? 'success' : 'pending'}
            onClick={() => onSelectParty(party)}
          />
        ))}
      </Section>
      
      {/* Recent Documents */}
      <Section title="DOCUMENTS">
        {documents.slice(0, 3).map((doc) => (
          <ListRow
            key={doc.id}
            icon={
              <div 
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: `${APPLE.color.blue}10` }}
              >
                <FileText className="w-5 h-5" style={{ color: APPLE.color.blue }} />
              </div>
            }
            title={doc.name}
            subtitle={`${doc.fieldsExtracted} fields extracted`}
            value={`${doc.confidence}%`}
            valueColor={doc.confidence >= 90 ? APPLE.color.green : doc.confidence >= 70 ? APPLE.color.orange : APPLE.color.red}
            onClick={() => onSelectDocument(doc)}
          />
        ))}
      </Section>
      
      {/* Top Payments */}
      <Section title="PAYMENTS">
        {payments.slice(0, 4).map((payment) => (
          <ListRow
            key={payment.id}
            icon={
              <div 
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: `${APPLE.color.green}10` }}
              >
                <DollarSign className="w-5 h-5" style={{ color: APPLE.color.green }} />
              </div>
            }
            title={payment.recipient || payment.label}
            subtitle={payment.label}
            value={formatCompactCurrency(payment.value)}
            status={payment.status === 'ready' ? 'success' : payment.status === 'blocked' ? 'error' : 'pending'}
            onClick={() => onSelectPayment(payment)}
          />
        ))}
      </Section>
    </div>
  );
}

// ============================================================================
// PARTIES TAB
// ============================================================================
function PartiesTab({ 
  parties,
  searchQuery,
  onSelect,
}: {
  parties: PartyNode[];
  searchQuery: string;
  onSelect: (party: PartyNode) => void;
}) {
  const filteredParties = parties.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.role.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const grouped = filteredParties.reduce((acc, party) => {
    const group = party.role.includes('buyer') || party.role.includes('seller') 
      ? 'principals' 
      : party.role.includes('shareholder') 
        ? 'shareholders'
        : 'advisors';
    if (!acc[group]) acc[group] = [];
    acc[group].push(party);
    return acc;
  }, {} as Record<string, PartyNode[]>);
  
  return (
    <div className="space-y-6">
      {Object.entries(grouped).map(([group, items]) => (
        <Section key={group} title={group.toUpperCase()}>
          {items.map((party) => (
            <ListRow
              key={party.id}
              icon={
                <div 
                  className="w-12 h-12 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: `${APPLE.color.purple}15` }}
                >
                  <span className="text-lg font-semibold" style={{ color: APPLE.color.purple }}>
                    {party.name.charAt(0)}
                  </span>
                </div>
              }
              title={party.name}
              subtitle={party.role.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
              status={party.verified ? 'success' : 'pending'}
              onClick={() => onSelect(party)}
            />
          ))}
        </Section>
      ))}
      
      {filteredParties.length === 0 && (
        <div className="text-center py-12">
          <Users className="w-12 h-12 mx-auto mb-4" style={{ color: APPLE.color.tertiaryLabel }} />
          <p className={APPLE.font.body} style={{ color: APPLE.color.secondaryLabel }}>
            No parties found
          </p>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// DOCUMENTS TAB
// ============================================================================
function DocumentsTab({ 
  documents,
  searchQuery,
  onSelect,
}: {
  documents: DocumentNode[];
  searchQuery: string;
  onSelect: (doc: DocumentNode) => void;
}) {
  const filteredDocs = documents.filter(d => 
    d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.type.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  return (
    <div className="space-y-6">
      <Section>
        {filteredDocs.map((doc) => (
          <ListRow
            key={doc.id}
            icon={
              <div 
                className="w-12 h-12 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: `${APPLE.color.blue}10` }}
              >
                <FileText className="w-6 h-6" style={{ color: APPLE.color.blue }} />
              </div>
            }
            title={doc.name}
            subtitle={`${doc.type} • ${doc.fieldsExtracted} fields`}
            value={`${doc.confidence}%`}
            valueColor={doc.confidence >= 90 ? APPLE.color.green : doc.confidence >= 70 ? APPLE.color.orange : APPLE.color.red}
            onClick={() => onSelect(doc)}
          />
        ))}
      </Section>
      
      {filteredDocs.length === 0 && (
        <div className="text-center py-12">
          <FileText className="w-12 h-12 mx-auto mb-4" style={{ color: APPLE.color.tertiaryLabel }} />
          <p className={APPLE.font.body} style={{ color: APPLE.color.secondaryLabel }}>
            No documents found
          </p>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// PAYMENTS TAB
// ============================================================================
function PaymentsTab({ 
  payments,
  searchQuery,
  onSelect,
}: {
  payments: MoneyNode[];
  searchQuery: string;
  onSelect: (payment: MoneyNode) => void;
}) {
  const filteredPayments = payments.filter(p => 
    p.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.recipient && p.recipient.toLowerCase().includes(searchQuery.toLowerCase()))
  );
  
  const totalReady = filteredPayments.filter(p => p.status === 'ready').reduce((sum, p) => sum + p.value, 0);
  const totalBlocked = filteredPayments.filter(p => p.status === 'blocked').reduce((sum, p) => sum + p.value, 0);
  
  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="px-4 grid grid-cols-2 gap-6">
        <StatCard 
          label="READY" 
          value={formatCompactCurrency(totalReady)}
          color={APPLE.color.green}
        />
        <StatCard 
          label="BLOCKED" 
          value={formatCompactCurrency(totalBlocked)}
          color={totalBlocked > 0 ? APPLE.color.red : APPLE.color.secondaryLabel}
        />
      </div>
      
      <Section>
        {filteredPayments.map((payment) => (
          <ListRow
            key={payment.id}
            icon={
              <div 
                className="w-12 h-12 rounded-xl flex items-center justify-center"
                style={{ 
                  backgroundColor: payment.status === 'blocked' 
                    ? `${APPLE.color.red}10` 
                    : `${APPLE.color.green}10` 
                }}
              >
                <DollarSign 
                  className="w-6 h-6" 
                  style={{ 
                    color: payment.status === 'blocked' ? APPLE.color.red : APPLE.color.green 
                  }} 
                />
              </div>
            }
            title={payment.recipient || payment.label}
            subtitle={payment.tier ? `Tier ${payment.tier} • ${payment.label}` : payment.label}
            value={formatCompactCurrency(payment.value)}
            status={payment.status === 'ready' ? 'success' : payment.status === 'blocked' ? 'error' : 'pending'}
            onClick={() => onSelect(payment)}
          />
        ))}
      </Section>
      
      {filteredPayments.length === 0 && (
        <div className="text-center py-12">
          <DollarSign className="w-12 h-12 mx-auto mb-4" style={{ color: APPLE.color.tertiaryLabel }} />
          <p className={APPLE.font.body} style={{ color: APPLE.color.secondaryLabel }}>
            No payments found
          </p>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// ISSUES TAB
// ============================================================================
function IssuesTab({ 
  issues,
  searchQuery,
  onSelect,
}: {
  issues: DiscrepancyNode[];
  searchQuery: string;
  onSelect: (issue: DiscrepancyNode) => void;
}) {
  const filteredIssues = issues.filter(i => 
    i.field.toLowerCase().includes(searchQuery.toLowerCase()) ||
    i.sourceDoc1.toLowerCase().includes(searchQuery.toLowerCase()) ||
    i.sourceDoc2.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  const sortedIssues = [...filteredIssues].sort((a, b) => 
    (severityOrder[a.severity as keyof typeof severityOrder] || 4) - 
    (severityOrder[b.severity as keyof typeof severityOrder] || 4)
  );
  
  return (
    <div className="space-y-6">
      {sortedIssues.length > 0 ? (
        <Section>
          {sortedIssues.map((issue) => (
            <ListRow
              key={issue.id}
              icon={
                <div 
                  className="w-12 h-12 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: `${APPLE.color.red}10` }}
                >
                  <AlertCircle className="w-6 h-6" style={{ color: APPLE.color.red }} />
                </div>
              }
              title={`${issue.field} Mismatch`}
              subtitle={`${issue.sourceDoc1}: ${issue.value1} vs ${issue.sourceDoc2}: ${issue.value2}`}
              value={issue.severity.charAt(0).toUpperCase() + issue.severity.slice(1)}
              valueColor={issue.severity === 'critical' || issue.severity === 'high' ? APPLE.color.red : APPLE.color.orange}
              onClick={() => onSelect(issue)}
            />
          ))}
        </Section>
      ) : (
        <div className="text-center py-12">
          <Check className="w-12 h-12 mx-auto mb-4" style={{ color: APPLE.color.green }} />
          <p className={APPLE.font.headline} style={{ color: APPLE.color.label }}>
            No Issues Found
          </p>
          <p className={cn(APPLE.font.body, "mt-2")} style={{ color: APPLE.color.secondaryLabel }}>
            All data is consistent across documents
          </p>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// DETAIL VIEWS
// ============================================================================
function PartyDetail({ party, onClose }: { party: PartyNode; onClose: () => void }) {
  return (
    <DetailSheet
      isOpen={true}
      onClose={onClose}
      title={party.name}
      subtitle={party.role.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
    >
      <div className="space-y-6">
        <Section>
          <ListRow
            title="Verification Status"
            value={party.verified ? 'Verified' : 'Pending'}
            status={party.verified ? 'success' : 'pending'}
            showChevron={false}
          />
          <ListRow
            title="KYC Status"
            value={party.kycComplete ? 'Complete' : 'Incomplete'}
            status={party.kycComplete ? 'success' : 'warning'}
            showChevron={false}
          />
        </Section>
        
        {!party.verified && (
          <button
            className="w-full py-4 rounded-xl font-semibold text-white transition-transform active:scale-[0.98]"
            style={{ backgroundColor: APPLE.color.blue }}
          >
            Verify Party
          </button>
        )}
      </div>
    </DetailSheet>
  );
}

function DocumentDetail({ doc, onClose }: { doc: DocumentNode; onClose: () => void }) {
  return (
    <DetailSheet
      isOpen={true}
      onClose={onClose}
      title={doc.name}
      subtitle={doc.type}
    >
      <div className="space-y-6">
        {/* Confidence */}
        <div className="px-4">
          <div className="flex items-center justify-between mb-2">
            <span className={APPLE.font.footnote} style={{ color: APPLE.color.secondaryLabel }}>
              EXTRACTION CONFIDENCE
            </span>
            <span 
              className={APPLE.font.headline}
              style={{ 
                color: doc.confidence >= 90 ? APPLE.color.green : doc.confidence >= 70 ? APPLE.color.orange : APPLE.color.red 
              }}
            >
              {doc.confidence}%
            </span>
          </div>
          <div 
            className="h-2 rounded-full overflow-hidden"
            style={{ backgroundColor: APPLE.color.secondaryBg }}
          >
            <div 
              className="h-full rounded-full transition-all duration-500"
              style={{ 
                width: `${doc.confidence}%`,
                backgroundColor: doc.confidence >= 90 ? APPLE.color.green : doc.confidence >= 70 ? APPLE.color.orange : APPLE.color.red,
              }}
            />
          </div>
        </div>
        
        <Section>
          <ListRow
            title="Fields Extracted"
            value={doc.fieldsExtracted.toString()}
            showChevron={false}
          />
          <ListRow
            title="Status"
            value={doc.status.charAt(0).toUpperCase() + doc.status.slice(1)}
            status={doc.status === 'complete' ? 'success' : doc.status === 'review' ? 'warning' : 'pending'}
            showChevron={false}
          />
        </Section>
        
        <div className="flex gap-3">
          <button
            className="flex-1 py-4 rounded-xl font-semibold border transition-transform active:scale-[0.98]"
            style={{ borderColor: APPLE.color.separator, color: APPLE.color.label }}
          >
            View Document
          </button>
          <button
            className="flex-1 py-4 rounded-xl font-semibold text-white transition-transform active:scale-[0.98]"
            style={{ backgroundColor: APPLE.color.blue }}
          >
            Re-extract
          </button>
        </div>
      </div>
    </DetailSheet>
  );
}

function PaymentDetail({ payment, onClose }: { payment: MoneyNode; onClose: () => void }) {
  return (
    <DetailSheet
      isOpen={true}
      onClose={onClose}
      title={payment.recipient || payment.label}
      subtitle={formatCurrency(payment.value)}
    >
      <div className="space-y-6">
        <Section>
          <ListRow
            title="Payment Type"
            value={payment.label}
            showChevron={false}
          />
          <ListRow
            title="Status"
            value={payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
            status={payment.status === 'ready' ? 'success' : payment.status === 'blocked' ? 'error' : 'pending'}
            showChevron={false}
          />
          {payment.tier && (
            <ListRow
              title="Waterfall Tier"
              value={`Tier ${payment.tier}`}
              showChevron={false}
            />
          )}
        </Section>
        
        {payment.status === 'ready' && (
          <button
            className="w-full py-4 rounded-xl font-semibold text-white transition-transform active:scale-[0.98]"
            style={{ backgroundColor: APPLE.color.green }}
          >
            Approve Payment
          </button>
        )}
        
        {payment.status === 'blocked' && (
          <button
            className="w-full py-4 rounded-xl font-semibold text-white transition-transform active:scale-[0.98]"
            style={{ backgroundColor: APPLE.color.red }}
          >
            Resolve Block
          </button>
        )}
      </div>
    </DetailSheet>
  );
}

function IssueDetail({ issue, onClose }: { issue: DiscrepancyNode; onClose: () => void }) {
  return (
    <DetailSheet
      isOpen={true}
      onClose={onClose}
      title={`${issue.field} Mismatch`}
      subtitle={`${issue.severity.charAt(0).toUpperCase() + issue.severity.slice(1)} severity`}
    >
      <div className="space-y-6">
        {/* Conflicting Values */}
        <div className="px-4">
          <span className={APPLE.font.footnote} style={{ color: APPLE.color.secondaryLabel }}>
            CONFLICTING VALUES
          </span>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div 
              className="p-4 rounded-xl"
              style={{ backgroundColor: APPLE.color.secondaryBg }}
            >
              <span className={APPLE.font.caption} style={{ color: APPLE.color.secondaryLabel }}>
                {issue.sourceDoc1}
              </span>
              <p className={cn(APPLE.font.headline, "mt-1")} style={{ color: APPLE.color.label }}>
                {issue.value1}
              </p>
            </div>
            <div 
              className="p-4 rounded-xl"
              style={{ backgroundColor: APPLE.color.secondaryBg }}
            >
              <span className={APPLE.font.caption} style={{ color: APPLE.color.secondaryLabel }}>
                {issue.sourceDoc2}
              </span>
              <p className={cn(APPLE.font.headline, "mt-1")} style={{ color: APPLE.color.label }}>
                {issue.value2}
              </p>
            </div>
          </div>
        </div>
        
        <div className="flex gap-3">
          <button
            className="flex-1 py-4 rounded-xl font-semibold border transition-transform active:scale-[0.98]"
            style={{ borderColor: APPLE.color.separator, color: APPLE.color.label }}
          >
            Use {issue.sourceDoc1}
          </button>
          <button
            className="flex-1 py-4 rounded-xl font-semibold text-white transition-transform active:scale-[0.98]"
            style={{ backgroundColor: APPLE.color.blue }}
          >
            Use {issue.sourceDoc2}
          </button>
        </div>
      </div>
    </DetailSheet>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================
export default function DealIntelligence() {
  const navigate = useNavigate();
  
  // Ontology store
  const { 
    currentDeal, 
    parties, 
    documents, 
    moneyNodes, 
    discrepancies,
    getReadyAmount,
    getBlockedAmount,
    nodes,
    setDealOntology,
  } = useDealOntologyStore();
  
  // Auto-initialize with sample data if ontology is empty
  useEffect(() => {
    if (isOntologyEmpty(nodes)) {
      console.log('[DealIntelligence] Ontology empty, loading sample data...');
      initializeSampleData({ setDealOntology });
    }
  }, [nodes, setDealOntology]);
  
  // State
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedParty, setSelectedParty] = useState<PartyNode | null>(null);
  const [selectedDocument, setSelectedDocument] = useState<DocumentNode | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<MoneyNode | null>(null);
  const [selectedIssue, setSelectedIssue] = useState<DiscrepancyNode | null>(null);
  
  // Calculations
  const readyAmount = getReadyAmount();
  const blockedAmount = getBlockedAmount();
  
  // Tabs configuration
  const tabs: Tab[] = [
    { id: 'overview', label: 'Overview', icon: TrendingUp },
    { id: 'parties', label: 'Parties', icon: Users, count: parties.length },
    { id: 'documents', label: 'Documents', icon: FileText, count: documents.length },
    { id: 'payments', label: 'Payments', icon: DollarSign, count: moneyNodes.length },
    { id: 'issues', label: 'Issues', icon: AlertCircle, count: discrepancies.length, hasAlert: discrepancies.length > 0 },
  ];
  
  // Deal info
  const dealName = currentDeal?.name || 'CloudMatrix Acquisition';
  const dealValue = currentDeal?.value || 125000000;
  
  return (
    <AppLayout>
      <div className="min-h-screen" style={{ backgroundColor: APPLE.color.secondaryBg }}>
        {/* Header */}
        <header 
          className="sticky top-0 z-30 border-b"
          style={{ 
            backgroundColor: 'rgba(255,255,255,0.8)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderColor: APPLE.color.separator,
          }}
        >
          <div className="max-w-6xl mx-auto px-6 py-4">
            {/* Top Row */}
            <div className="flex items-center justify-between mb-4">
              <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 text-[15px] font-medium transition-colors hover:opacity-70"
                style={{ color: APPLE.color.blue }}
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            </div>
            
            {/* Title */}
            <div className="mb-6">
              <h1 className={APPLE.font.title} style={{ color: APPLE.color.label }}>
                {dealName}
              </h1>
              <p className={cn(APPLE.font.body, "mt-1")} style={{ color: APPLE.color.secondaryLabel }}>
                {formatCurrency(dealValue)} • Deal Intelligence
              </p>
            </div>
            
            {/* Tabs */}
            <div className="flex items-center justify-between gap-4">
              <TabBar tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />
              
              {activeTab !== 'overview' && (
                <div className="w-64">
                  <SearchBar 
                    value={searchQuery} 
                    onChange={setSearchQuery}
                    placeholder={`Search ${activeTab}...`}
                  />
                </div>
              )}
            </div>
          </div>
        </header>
        
        {/* Content */}
        <main className="max-w-6xl mx-auto px-6 py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'overview' && (
                <OverviewTab
                  deal={{ name: dealName, value: dealValue, peScore: currentDeal?.peScore }}
                  parties={parties}
                  documents={documents}
                  payments={moneyNodes}
                  issues={discrepancies}
                  readyAmount={readyAmount}
                  blockedAmount={blockedAmount}
                  onSelectParty={setSelectedParty}
                  onSelectDocument={setSelectedDocument}
                  onSelectPayment={setSelectedPayment}
                  onSelectIssue={setSelectedIssue}
                />
              )}
              
              {activeTab === 'parties' && (
                <PartiesTab
                  parties={parties}
                  searchQuery={searchQuery}
                  onSelect={setSelectedParty}
                />
              )}
              
              {activeTab === 'documents' && (
                <DocumentsTab
                  documents={documents}
                  searchQuery={searchQuery}
                  onSelect={setSelectedDocument}
                />
              )}
              
              {activeTab === 'payments' && (
                <PaymentsTab
                  payments={moneyNodes}
                  searchQuery={searchQuery}
                  onSelect={setSelectedPayment}
                />
              )}
              
              {activeTab === 'issues' && (
                <IssuesTab
                  issues={discrepancies}
                  searchQuery={searchQuery}
                  onSelect={setSelectedIssue}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
        
        {/* Detail Sheets */}
        {selectedParty && (
          <PartyDetail party={selectedParty} onClose={() => setSelectedParty(null)} />
        )}
        {selectedDocument && (
          <DocumentDetail doc={selectedDocument} onClose={() => setSelectedDocument(null)} />
        )}
        {selectedPayment && (
          <PaymentDetail payment={selectedPayment} onClose={() => setSelectedPayment(null)} />
        )}
        {selectedIssue && (
          <IssueDetail issue={selectedIssue} onClose={() => setSelectedIssue(null)} />
        )}
      </div>
    </AppLayout>
  );
}
