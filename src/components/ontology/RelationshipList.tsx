import { ArrowRight, ArrowLeft, ArrowLeftRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { OntologyRelationship, RelationshipType } from '@/lib/ontology/types';

interface RelationshipListProps {
  relationships: OntologyRelationship[];
  currentObjectId: string;
  onNavigate?: (objectId: string, objectType: string) => void;
  compact?: boolean;
}

const relationshipLabels: Record<RelationshipType, string> = {
  HAS_PARTY: 'Has Party',
  HAS_RECIPIENT: 'Has Recipient',
  HAS_DOCUMENT: 'Has Document',
  HAS_WATERFALL: 'Has Waterfall',
  HAS_DISCREPANCY: 'Has Discrepancy',
  HAS_ESCROW: 'Has Escrow',
  PARTY_TO: 'Party To',
  REPRESENTS: 'Represents',
  RECEIVES_FROM: 'Receives From',
  HAS_BANK_ACCOUNT: 'Has Bank Account',
  MENTIONED_IN: 'Mentioned In',
  RECEIVES_VIA: 'Receives Via',
  AFFILIATED_WITH: 'Affiliated With',
  BELONGS_TO: 'Belongs To',
  SOURCED_FROM: 'Sourced From',
  CONTAINS: 'Contains',
  CONFLICTS_WITH: 'Conflicts With',
  EXTRACTED_FROM: 'Extracted From',
  REFERS_TO: 'Refers To',
  USED_IN: 'Used In',
  HAS_TIER: 'Has Tier',
  PART_OF: 'Part Of',
  DISTRIBUTES_TO: 'Distributes To',
  FUNDED_BY: 'Funded By',
  CALCULATED_FROM: 'Calculated From',
  HELD_FROM: 'Held From',
  MANAGED_BY: 'Managed By',
  AFFECTS: 'Affects',
  FOUND_BETWEEN: 'Found Between',
  RELATED_TO: 'Related To',
  PRODUCES: 'Produces',
};

const getRelationshipColor = (type: RelationshipType): string => {
  if (type.startsWith('HAS_')) return 'bg-blue-500/20 text-blue-400';
  if (type.includes('CONFLICT') || type.includes('DISCREPANCY')) return 'bg-red-500/20 text-red-400';
  if (type.includes('RECEIVES') || type.includes('DISTRIBUTES')) return 'bg-green-500/20 text-green-400';
  if (type.includes('EXTRACTED') || type.includes('CONTAINS')) return 'bg-cyan-500/20 text-cyan-400';
  return 'bg-muted text-muted-foreground';
};

export function RelationshipList({ 
  relationships, 
  currentObjectId, 
  onNavigate,
  compact = false 
}: RelationshipListProps) {
  const outgoing = relationships.filter(r => r.fromId === currentObjectId);
  const incoming = relationships.filter(r => r.toId === currentObjectId);

  if (relationships.length === 0) {
    return (
      <div className="text-sm text-muted-foreground py-4 text-center">
        No relationships found
      </div>
    );
  }

  const renderRelationship = (rel: OntologyRelationship, direction: 'outgoing' | 'incoming') => {
    const targetId = direction === 'outgoing' ? rel.toId : rel.fromId;
    const targetType = direction === 'outgoing' ? rel.toType : rel.fromType;
    const Icon = direction === 'outgoing' ? ArrowRight : ArrowLeft;

    return (
      <div
        key={rel.id}
        onClick={() => onNavigate?.(targetId, targetType)}
        className={`flex items-center gap-2 p-2 rounded-lg border border-border/50 ${
          onNavigate ? 'cursor-pointer hover:bg-muted/50 transition-colors' : ''
        }`}
      >
        <Icon className="h-3 w-3 text-muted-foreground shrink-0" />
        <Badge 
          variant="outline" 
          className={`text-xs shrink-0 ${getRelationshipColor(rel.relationshipType)}`}
        >
          {relationshipLabels[rel.relationshipType] || rel.relationshipType}
        </Badge>
        <span className="text-sm truncate">
          {targetType.replace(/_/g, ' ')}
        </span>
        <span className="text-xs text-muted-foreground truncate ml-auto">
          {targetId.substring(0, 8)}...
        </span>
      </div>
    );
  };

  if (compact) {
    return (
      <div className="space-y-1">
        {relationships.slice(0, 5).map(rel => {
          const direction = rel.fromId === currentObjectId ? 'outgoing' : 'incoming';
          return renderRelationship(rel, direction);
        })}
        {relationships.length > 5 && (
          <div className="text-xs text-muted-foreground text-center py-1">
            +{relationships.length - 5} more relationships
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {outgoing.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-2">
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Outgoing ({outgoing.length})</span>
          </div>
          <div className="space-y-1 pl-6">
            {outgoing.map(rel => renderRelationship(rel, 'outgoing'))}
          </div>
        </div>
      )}
      
      {incoming.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-2">
            <ArrowLeft className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Incoming ({incoming.length})</span>
          </div>
          <div className="space-y-1 pl-6">
            {incoming.map(rel => renderRelationship(rel, 'incoming'))}
          </div>
        </div>
      )}
    </div>
  );
}
