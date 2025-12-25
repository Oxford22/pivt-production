/**
 * PIVT Ontology Node Component
 * Custom React Flow node for displaying ontology entities
 */

import React, { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import {
  FileText,
  Users,
  DollarSign,
  AlertTriangle,
  Building2,
  Briefcase,
  CreditCard,
  Target,
  Shield,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { OntologyNodeType } from '@/lib/pivt-ontology/types';

interface OntologyNodeData {
  label: string;
  nodeType: OntologyNodeType;
  properties: Record<string, any>;
  confidence?: number;
  color: string;
}

const nodeIcons: Record<OntologyNodeType, React.ReactNode> = {
  deal: <Briefcase className="h-4 w-4" />,
  party: <Building2 className="h-4 w-4" />,
  recipient: <Users className="h-4 w-4" />,
  document: <FileText className="h-4 w-4" />,
  discrepancy: <AlertTriangle className="h-4 w-4" />,
  payment: <DollarSign className="h-4 w-4" />,
  milestone: <Target className="h-4 w-4" />,
  covenant: <Shield className="h-4 w-4" />,
  facility: <CreditCard className="h-4 w-4" />,
};

const nodeLabels: Record<OntologyNodeType, string> = {
  deal: 'Deal',
  party: 'Party',
  recipient: 'Recipient',
  document: 'Document',
  discrepancy: 'Issue',
  payment: 'Payment',
  milestone: 'Milestone',
  covenant: 'Covenant',
  facility: 'Facility',
};

function OntologyNodeComponent({ data, selected }: NodeProps<OntologyNodeData>) {
  const { label, nodeType, properties, confidence, color } = data;
  const isDeal = nodeType === 'deal';
  const isDiscrepancy = nodeType === 'discrepancy';

  // Format currency
  const formatCurrency = (value: number) => {
    if (value >= 1e9) return `$${(value / 1e9).toFixed(1)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
    if (value >= 1e3) return `$${(value / 1e3).toFixed(1)}K`;
    return `$${value.toFixed(0)}`;
  };

  // Get subtitle based on node type
  const getSubtitle = () => {
    switch (nodeType) {
      case 'deal':
        return properties.purchasePrice
          ? formatCurrency(properties.purchasePrice)
          : properties.dealType || 'M&A Deal';
      case 'party':
        return properties.role?.replace(/_/g, ' ') || 'Party';
      case 'recipient':
        return properties.netAmount
          ? formatCurrency(properties.netAmount)
          : properties.ownershipPercentage
          ? `${properties.ownershipPercentage}%`
          : 'Recipient';
      case 'document':
        return properties.documentType?.replace(/_/g, ' ') || properties.fileType;
      case 'discrepancy':
        return properties.severity?.toUpperCase() || 'Issue';
      case 'payment':
        return properties.amount ? formatCurrency(properties.amount) : 'Payment';
      case 'facility':
        return properties.commitmentAmount
          ? formatCurrency(properties.commitmentAmount)
          : properties.facilityType?.replace(/_/g, ' ');
      default:
        return nodeLabels[nodeType];
    }
  };

  return (
    <div
      className={`
        relative px-4 py-3 rounded-xl border-2 shadow-lg backdrop-blur-sm
        transition-all duration-200 min-w-[160px] max-w-[220px]
        ${selected ? 'ring-2 ring-offset-2 ring-primary' : ''}
        ${isDeal ? 'min-w-[200px]' : ''}
        ${isDiscrepancy ? 'animate-pulse' : ''}
      `}
      style={{
        backgroundColor: `${color}15`,
        borderColor: color,
      }}
    >
      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Top}
        className="!w-3 !h-3 !border-2"
        style={{ backgroundColor: color, borderColor: 'white' }}
      />

      {/* Header */}
      <div className="flex items-center gap-2 mb-1">
        <div
          className="p-1.5 rounded-lg"
          style={{ backgroundColor: `${color}30` }}
        >
          <span style={{ color }}>{nodeIcons[nodeType]}</span>
        </div>
        <Badge
          variant="outline"
          className="text-[10px] px-1.5 py-0"
          style={{ borderColor: color, color }}
        >
          {nodeLabels[nodeType]}
        </Badge>
        {confidence && (
          <span className="text-[10px] text-muted-foreground ml-auto">
            {confidence}%
          </span>
        )}
      </div>

      {/* Label */}
      <p
        className="font-semibold text-sm truncate"
        style={{ color }}
        title={label}
      >
        {label}
      </p>

      {/* Subtitle */}
      <p className="text-xs text-muted-foreground truncate">{getSubtitle()}</p>

      {/* Severity indicator for discrepancies */}
      {isDiscrepancy && properties.severity && (
        <div className="absolute -top-2 -right-2">
          <span
            className={`
              flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white
              ${properties.severity === 'critical' ? 'bg-red-500' : ''}
              ${properties.severity === 'high' ? 'bg-orange-500' : ''}
              ${properties.severity === 'medium' ? 'bg-yellow-500' : ''}
              ${properties.severity === 'low' ? 'bg-blue-500' : ''}
            `}
          >
            !
          </span>
        </div>
      )}

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-3 !h-3 !border-2"
        style={{ backgroundColor: color, borderColor: 'white' }}
      />
    </div>
  );
}

export const OntologyNode = memo(OntologyNodeComponent);
