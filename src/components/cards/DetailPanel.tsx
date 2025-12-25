/**
 * DetailPanel Component
 * 
 * Slide-in panel for showing detailed information
 * Follows Apple design - tap to learn more, no page navigation
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  ExternalLink,
  FileText,
  Users,
  DollarSign,
  AlertTriangle,
  Check,
  X,
  Clock,
  Building2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { COLORS, getSeverityColor, getStatusColor } from './colors';
import { formatCurrency } from '@/lib/pivt-ontology/deal-ontology-builder';

// ============================================================================
// TYPES
// ============================================================================

export interface PartyDetailData {
  id: string;
  name: string;
  role: string;
  verified: boolean;
  kycComplete: boolean;
  email?: string;
  phone?: string;
  address?: string;
  taxId?: string;
}

export interface DocumentDetailData {
  id: string;
  name: string;
  type: string;
  confidence: number;
  fieldsExtracted: number;
  status: string;
  uploadedAt?: string;
  extractedAt?: string;
  fileSize?: string;
}

export interface MoneyDetailData {
  id: string;
  label: string;
  amount: number;
  recipient?: string;
  status: string;
  tier?: number;
  currency?: string;
  bankAccount?: string;
  wireReference?: string;
  scheduledDate?: string;
}

export interface ProblemDetailData {
  id: string;
  type: string;
  severity: string;
  title: string;
  description?: string;
  values?: {
    source1: string;
    value1: string;
    source2: string;
    value2: string;
  };
  createdAt?: string;
  field?: string;
}

export type DetailPanelItem =
  | { type: 'party'; data: PartyDetailData }
  | { type: 'document'; data: DocumentDetailData }
  | { type: 'money'; data: MoneyDetailData }
  | { type: 'problem'; data: ProblemDetailData }
  | null;

export interface DetailPanelProps {
  item: DetailPanelItem;
  onClose: () => void;
  onAction?: (action: string, itemId: string) => void;
}

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

function InfoRow({ label, value, valueColor }: { label: string; value: React.ReactNode; valueColor?: string }) {
  return (
    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
      <span className="text-gray-600">{label}</span>
      <span className={cn("font-semibold", valueColor || "text-gray-900")}>{value}</span>
    </div>
  );
}

function SectionHeader({ icon: Icon, title, color }: { icon: React.ComponentType<{ className?: string }>; title: string; color: string }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div 
        className="w-12 h-12 rounded-xl flex items-center justify-center"
        style={{ backgroundColor: `${color}15` }}
      >
        <Icon className="w-6 h-6" style={{ color }} />
      </div>
      <h3 className="text-xl font-bold text-gray-900">{title}</h3>
    </div>
  );
}

// ============================================================================
// DETAIL RENDERERS
// ============================================================================

function PartyDetail({ data, onAction }: { data: PartyDetailData; onAction?: (action: string) => void }) {
  const roleLabels: Record<string, string> = {
    buyer: 'Buyer',
    seller: 'Seller',
    target: 'Target',
    advisor: 'Advisor',
    lender: 'Lender',
    shareholder: 'Shareholder',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div 
          className="w-16 h-16 rounded-full flex items-center justify-center text-white text-xl font-bold"
          style={{ backgroundColor: COLORS.party }}
        >
          {data.name.charAt(0)}
        </div>
        <div>
          <h3 className="text-xl font-bold text-gray-900">{data.name}</h3>
          <p className="text-gray-600">{roleLabels[data.role] || data.role}</p>
        </div>
      </div>
      
      <div className="space-y-3">
        <InfoRow 
          label="Verification Status" 
          value={
            <Badge variant={data.verified ? 'default' : 'outline'}>
              {data.verified ? 'Verified' : 'Pending'}
            </Badge>
          } 
        />
        <InfoRow 
          label="KYC Status" 
          value={
            <Badge variant={data.kycComplete ? 'default' : 'outline'}>
              {data.kycComplete ? 'Complete' : 'Incomplete'}
            </Badge>
          } 
        />
        {data.email && <InfoRow label="Email" value={data.email} />}
        {data.phone && <InfoRow label="Phone" value={data.phone} />}
        {data.taxId && <InfoRow label="Tax ID" value={data.taxId} />}
      </div>
      
      <div className="flex gap-3">
        <Button className="flex-1" variant="outline" onClick={() => onAction?.('view')}>
          <ExternalLink className="w-4 h-4 mr-2" />
          View Full Profile
        </Button>
        {!data.verified && (
          <Button className="flex-1" onClick={() => onAction?.('verify')}>
            <Check className="w-4 h-4 mr-2" />
            Verify
          </Button>
        )}
      </div>
    </div>
  );
}

function DocumentDetail({ data, onAction }: { data: DocumentDetailData; onAction?: (action: string) => void }) {
  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 90) return COLORS.success;
    if (confidence >= 70) return COLORS.warning;
    return COLORS.error;
  };

  return (
    <div className="space-y-6">
      <SectionHeader icon={FileText} title={data.name} color={COLORS.document} />
      
      <div className="space-y-3">
        <InfoRow label="Document Type" value={data.type} />
        
        <div className="p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Extraction Confidence</span>
            <span 
              className="font-semibold"
              style={{ color: getConfidenceColor(data.confidence) }}
            >
              {data.confidence}%
            </span>
          </div>
          <Progress value={data.confidence} className="h-3" />
        </div>
        
        <InfoRow label="Fields Extracted" value={data.fieldsExtracted} />
        <InfoRow 
          label="Status" 
          value={
            <Badge className={cn(
              data.status === 'complete' && "bg-green-100 text-green-700",
              data.status === 'processing' && "bg-amber-100 text-amber-700",
              data.status === 'review' && "bg-red-100 text-red-700",
            )}>
              {data.status}
            </Badge>
          } 
        />
        {data.uploadedAt && <InfoRow label="Uploaded" value={data.uploadedAt} />}
        {data.fileSize && <InfoRow label="File Size" value={data.fileSize} />}
      </div>
      
      <div className="flex gap-3">
        <Button className="flex-1" variant="outline" onClick={() => onAction?.('view')}>
          <ExternalLink className="w-4 h-4 mr-2" />
          View Document
        </Button>
        <Button className="flex-1" onClick={() => onAction?.('reextract')}>
          Re-extract
        </Button>
      </div>
    </div>
  );
}

function MoneyDetail({ data, onAction }: { data: MoneyDetailData; onAction?: (action: string) => void }) {
  const statusConfig = getStatusColor(data.status);
  const isBlocked = data.status === 'blocked' || data.status === 'failed';
  const isPending = data.status === 'pending' || data.status === 'processing';

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div 
          className="w-16 h-16 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: isBlocked ? COLORS.problemBg : COLORS.moneyBg }}
        >
          <DollarSign 
            className="w-8 h-8" 
            style={{ color: isBlocked ? COLORS.error : COLORS.money }} 
          />
        </div>
        <div>
          <h3 className="text-xl font-bold text-gray-900">
            {data.recipient || data.label}
          </h3>
          <p 
            className="text-2xl font-bold" 
            style={{ color: isBlocked ? COLORS.error : COLORS.money }}
          >
            {formatCurrency(data.amount)}
          </p>
        </div>
      </div>
      
      <div className="space-y-3">
        <InfoRow 
          label="Payment Status" 
          value={
            <Badge 
              variant="outline"
              style={{ 
                borderColor: statusConfig.color, 
                color: statusConfig.color,
                backgroundColor: statusConfig.bg,
              }}
            >
              {data.status}
            </Badge>
          } 
        />
        {data.tier && <InfoRow label="Waterfall Tier" value={`Tier ${data.tier}`} />}
        {data.currency && <InfoRow label="Currency" value={data.currency} />}
        {data.bankAccount && <InfoRow label="Bank Account" value={`****${data.bankAccount.slice(-4)}`} />}
        {data.wireReference && <InfoRow label="Wire Reference" value={data.wireReference} />}
        {data.scheduledDate && <InfoRow label="Scheduled Date" value={data.scheduledDate} />}
      </div>
      
      <div className="flex gap-3">
        {isPending && (
          <Button className="flex-1" onClick={() => onAction?.('approve')}>
            <Check className="w-4 h-4 mr-2" />
            Approve Payment
          </Button>
        )}
        {isBlocked && (
          <Button className="flex-1" variant="destructive" onClick={() => onAction?.('unblock')}>
            Resolve Block
          </Button>
        )}
        <Button className="flex-1" variant="outline" onClick={() => onAction?.('view')}>
          <ExternalLink className="w-4 h-4 mr-2" />
          View Details
        </Button>
      </div>
    </div>
  );
}

function ProblemDetail({ data, onAction }: { data: ProblemDetailData; onAction?: (action: string) => void }) {
  const severityConfig = getSeverityColor(data.severity);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div 
          className="w-16 h-16 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: COLORS.problemBg }}
        >
          <AlertTriangle className="w-8 h-8" style={{ color: COLORS.problem }} />
        </div>
        <div>
          <h3 className="text-xl font-bold text-gray-900">{data.title}</h3>
          <Badge 
            variant="outline"
            className="mt-1"
            style={{ 
              borderColor: severityConfig.color, 
              color: severityConfig.color,
              backgroundColor: severityConfig.bg,
            }}
          >
            {data.severity} severity
          </Badge>
        </div>
      </div>
      
      {data.description && (
        <p className="text-gray-600">{data.description}</p>
      )}
      
      {data.values && (
        <div className="space-y-3">
          <h4 className="font-semibold text-gray-900">Conflicting Values</h4>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
              <div className="text-xs text-gray-500 mb-1">{data.values.source1}</div>
              <div className="font-semibold text-gray-900">{data.values.value1}</div>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
              <div className="text-xs text-gray-500 mb-1">{data.values.source2}</div>
              <div className="font-semibold text-gray-900">{data.values.value2}</div>
            </div>
          </div>
        </div>
      )}
      
      {data.field && (
        <InfoRow label="Affected Field" value={data.field} />
      )}
      {data.createdAt && (
        <InfoRow label="Detected" value={data.createdAt} />
      )}
      
      <div className="flex gap-3">
        {data.values ? (
          <>
            <Button 
              className="flex-1" 
              variant="outline"
              onClick={() => onAction?.('use_source1')}
            >
              Use {data.values.source1}
            </Button>
            <Button 
              className="flex-1"
              onClick={() => onAction?.('use_source2')}
            >
              Use {data.values.source2}
            </Button>
          </>
        ) : (
          <>
            <Button 
              className="flex-1" 
              variant="outline"
              onClick={() => onAction?.('dismiss')}
            >
              Dismiss
            </Button>
            <Button 
              className="flex-1"
              onClick={() => onAction?.('resolve')}
            >
              Resolve
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function DetailPanel({ item, onClose, onAction }: DetailPanelProps) {
  if (!item) return null;

  const handleAction = (action: string) => {
    onAction?.(action, item.data.id);
  };

  const renderContent = () => {
    switch (item.type) {
      case 'party':
        return <PartyDetail data={item.data} onAction={handleAction} />;
      case 'document':
        return <DocumentDetail data={item.data} onAction={handleAction} />;
      case 'money':
        return <MoneyDetail data={item.data} onAction={handleAction} />;
      case 'problem':
        return <ProblemDetail data={item.data} onAction={handleAction} />;
      default:
        return null;
    }
  };

  return (
    <Sheet open={!!item} onOpenChange={() => onClose()}>
      <SheetContent className="w-[400px] sm:w-[540px] overflow-y-auto">
        <SheetHeader className="sr-only">
          <SheetTitle>Details</SheetTitle>
          <SheetDescription>View and manage item details</SheetDescription>
        </SheetHeader>
        <div className="mt-6">
          {renderContent()}
        </div>
      </SheetContent>
    </Sheet>
  );
}
