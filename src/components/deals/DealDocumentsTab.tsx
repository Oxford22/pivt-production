/**
 * DealDocumentsTab Component
 * 
 * Wrapper that uses the enhanced DealDocumentsWithAnalysis component
 * for automatic AI extraction and discrepancy detection.
 */

import DealDocumentsWithAnalysis from "@/components/DealDocumentsWithAnalysis";

interface DealDocumentsTabProps {
  dealId: string;
}

export function DealDocumentsTab({ dealId }: DealDocumentsTabProps) {
  return <DealDocumentsWithAnalysis dealId={dealId} />;
}

export default DealDocumentsTab;
