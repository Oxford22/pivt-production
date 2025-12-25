/**
 * ExtractionResultsLive Component
 * 
 * Shows extracted data populating in real-time with animations.
 * Displays recipient cards with confidence indicators and shimmer loading.
 */

import React, { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { useDocumentExtractions, DocumentExtraction } from '@/hooks/usePipelineRealtime';
import { 
  User, 
  Building2, 
  DollarSign, 
  AlertTriangle,
  CheckCircle,
  Loader2,
  Database
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

interface ExtractionResultsLiveProps {
  dealId: string;
  className?: string;
}

interface RecipientData {
  name: string;
  entity_type?: string;
  ownership_percentage?: number;
  gross_amount?: number;
  net_amount?: number;
  confidence?: number;
}

function formatCurrency(amount: number): string {
  if (amount >= 1000000) {
    return `$${(amount / 1000000).toFixed(1)}M`;
  }
  if (amount >= 1000) {
    return `$${(amount / 1000).toFixed(0)}K`;
  }
  return `$${amount.toFixed(0)}`;
}

function formatPercentage(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function getConfidenceColor(confidence: number): string {
  if (confidence >= 0.9) return 'text-green-500';
  if (confidence >= 0.7) return 'text-yellow-500';
  return 'text-red-500';
}

function getConfidenceBg(confidence: number): string {
  if (confidence >= 0.9) return 'bg-green-500/10 border-green-500/20';
  if (confidence >= 0.7) return 'bg-yellow-500/10 border-yellow-500/20';
  return 'bg-red-500/10 border-red-500/20';
}

interface RecipientCardProps {
  recipient: RecipientData;
  index: number;
  isNew?: boolean;
}

function RecipientCard({ recipient, index, isNew }: RecipientCardProps) {
  const [isVisible, setIsVisible] = useState(!isNew);
  const confidence = recipient.confidence || 0.85;
  const amount = recipient.gross_amount || recipient.net_amount || 0;
  const ownership = recipient.ownership_percentage || 0;

  useEffect(() => {
    if (isNew) {
      // Staggered animation
      const timer = setTimeout(() => setIsVisible(true), index * 50);
      return () => clearTimeout(timer);
    }
  }, [isNew, index]);

  return (
    <div 
      className={cn(
        "border rounded-lg p-3 transition-all duration-300",
        getConfidenceBg(confidence),
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {recipient.entity_type === 'corporation' || recipient.entity_type === 'llc' ? (
            <Building2 className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          ) : (
            <User className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          )}
          <span className="font-medium text-sm truncate">{recipient.name}</span>
        </div>
        {confidence < 0.7 && (
          <AlertTriangle className="h-4 w-4 text-yellow-500 flex-shrink-0" />
        )}
      </div>
      
      <div className="mt-2 flex items-center justify-between text-sm">
        <div className="flex items-center gap-1 text-muted-foreground">
          {ownership > 0 && (
            <span>{formatPercentage(ownership)}</span>
          )}
          {ownership > 0 && amount > 0 && <span>·</span>}
          {amount > 0 && (
            <span className="font-medium text-foreground">{formatCurrency(amount)}</span>
          )}
        </div>
        <div className={cn("flex items-center gap-1 text-xs", getConfidenceColor(confidence))}>
          {confidence >= 0.9 ? (
            <CheckCircle className="h-3 w-3" />
          ) : (
            <AlertTriangle className="h-3 w-3" />
          )}
          <span>{Math.round(confidence * 100)}%</span>
        </div>
      </div>
    </div>
  );
}

function ShimmerCard() {
  return (
    <div className="border rounded-lg p-3 bg-muted/50">
      <div className="flex items-center gap-2">
        <Skeleton className="h-4 w-4 rounded" />
        <Skeleton className="h-4 w-24" />
      </div>
      <div className="mt-2 flex items-center justify-between">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-3 w-12" />
      </div>
    </div>
  );
}

export function ExtractionResultsLive({ dealId, className }: ExtractionResultsLiveProps) {
  const { extractions, isLoading } = useDocumentExtractions(dealId);
  const [displayedRecipients, setDisplayedRecipients] = useState<RecipientData[]>([]);
  const [isAnimating, setIsAnimating] = useState(false);

  // Process extractions to get recipients
  useEffect(() => {
    const recipients: RecipientData[] = [];
    
    extractions.forEach(extraction => {
      const data = extraction.extracted_data;
      const confidenceScores = extraction.confidence_scores || {};
      
      // Handle cap table extractions
      if (extraction.document_type === 'cap_table' && data.shareholders) {
        data.shareholders.forEach((shareholder: any) => {
          recipients.push({
            name: shareholder.name,
            entity_type: shareholder.entity_type,
            ownership_percentage: shareholder.ownership_percentage,
            confidence: confidenceScores[shareholder.name] || extraction.overall_confidence,
          });
        });
      }
      
      // Handle payout schedule extractions
      if (extraction.document_type === 'payout_schedule' && data.recipients) {
        data.recipients.forEach((recipient: any) => {
          // Check if already added from cap table
          const existing = recipients.find(r => 
            r.name.toLowerCase() === recipient.name.toLowerCase()
          );
          if (existing) {
            existing.gross_amount = recipient.gross_amount;
            existing.net_amount = recipient.net_amount;
          } else {
            recipients.push({
              name: recipient.name,
              gross_amount: recipient.gross_amount,
              net_amount: recipient.net_amount,
              confidence: confidenceScores[recipient.name] || extraction.overall_confidence,
            });
          }
        });
      }
    });

    // Animate new recipients
    if (recipients.length > displayedRecipients.length) {
      setIsAnimating(true);
      setTimeout(() => setIsAnimating(false), recipients.length * 50 + 300);
    }
    
    setDisplayedRecipients(recipients);
  }, [extractions]);

  const totalRecipients = displayedRecipients.length;
  const lowConfidenceCount = displayedRecipients.filter(r => (r.confidence || 0) < 0.7).length;

  if (isLoading) {
    return (
      <div className={cn("space-y-4", className)}>
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Extracted Data</h3>
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {[...Array(6)].map((_, i) => (
            <ShimmerCard key={i} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="font-semibold flex items-center gap-2">
          Extracted Data
          {totalRecipients > 0 && (
            <Badge variant="secondary" className="font-normal">
              {totalRecipients} recipients
            </Badge>
          )}
        </h3>
        {lowConfidenceCount > 0 && (
          <Badge variant="outline" className="text-yellow-500 border-yellow-500/50">
            <AlertTriangle className="h-3 w-3 mr-1" />
            {lowConfidenceCount} need review
          </Badge>
        )}
      </div>

      {/* Recipients grid */}
      {totalRecipients > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {displayedRecipients.map((recipient, index) => (
            <RecipientCard 
              key={`${recipient.name}-${index}`}
              recipient={recipient}
              index={index}
              isNew={isAnimating}
            />
          ))}
          {/* Show shimmer placeholders while animating */}
          {isAnimating && [...Array(3)].map((_, i) => (
            <ShimmerCard key={`shimmer-${i}`} />
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-muted-foreground">
          <Database className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">No data extracted yet</p>
          <p className="text-xs">Upload documents to see extracted information</p>
        </div>
      )}

      {/* Summary stats */}
      {totalRecipients > 0 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground pt-2 border-t">
          <span>
            Total: {formatCurrency(displayedRecipients.reduce((sum, r) => sum + (r.gross_amount || r.net_amount || 0), 0))}
          </span>
          <span>
            Avg confidence: {Math.round(displayedRecipients.reduce((sum, r) => sum + (r.confidence || 0), 0) / totalRecipients * 100)}%
          </span>
        </div>
      )}
    </div>
  );
}

export default ExtractionResultsLive;
