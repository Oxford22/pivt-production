/**
 * DemoLive Page
 * 
 * The unified "Magic Moment" demo experience.
 * Combines all real-time components into a single impressive view.
 * Shows document processing, extraction, discrepancies, and readiness score live.
 */

import React, { useState, useCallback, useRef } from 'react';
import { cn } from '@/lib/utils';
import { 
  DocumentProcessingStatus, 
  ExtractionResultsLive, 
  DiscrepancyFeed, 
  DealReadinessScore 
} from '@/components/realtime';
import { useDemoStore } from '@/lib/demo/demoStore';
import { SAMPLE_DEALS } from '@/lib/demo/sampleData';
import { supabase } from '@/integrations/supabase/client';
import { 
  Upload, 
  FileUp, 
  RefreshCw, 
  Play,
  Loader2,
  FileText,
  X,
  ChevronRight,
  Sparkles,
  Zap
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface UploadedDocument {
  id: string;
  filename: string;
  status: 'uploading' | 'processing' | 'complete' | 'error';
}

export default function DemoLive() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Demo state
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [uploadedDocuments, setUploadedDocuments] = useState<UploadedDocument[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // Get demo store for sample data
  const { setDeal, resetDemo, deal: currentDeal } = useDemoStore();
  
  // Helper to load sample deal
  const loadSampleDeal = (dealKey: string) => {
    const dealData = SAMPLE_DEALS[dealKey as keyof typeof SAMPLE_DEALS];
    if (dealData) {
      setDeal({
        id: `demo-${dealKey}`,
        name: dealData.name,
        type: 'stock_purchase',
        description: dealData.description || '',
        purchasePrice: dealData.dealValue,
        escrowAmount: dealData.dealValue * 0.1,
        phase: 'active',
        status: 'on_track',
        buyer: { name: 'Demo Buyer', counsel: 'Demo Law Firm' },
        seller: { name: 'Demo Seller', counsel: 'Demo Legal' },
      });
    }
  };

  // Handle file upload
  const handleFileUpload = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!selectedDealId) {
      toast({
        title: 'Select a deal first',
        description: 'Please select or create a deal before uploading documents.',
        variant: 'destructive',
      });
      return;
    }

    setIsUploading(true);

    for (const file of Array.from(files)) {
      const docId = crypto.randomUUID();
      
      // Add to uploaded documents list
      setUploadedDocuments(prev => [...prev, {
        id: docId,
        filename: file.name,
        status: 'uploading',
      }]);

      try {
        // Upload to Supabase Storage
        const storagePath = `deals/${selectedDealId}/documents/${file.name}`;
        const { error: uploadError } = await supabase.storage
          .from('documents')
          .upload(storagePath, file, { upsert: true });

        if (uploadError) {
          throw uploadError;
        }

        // Update status to processing
        setUploadedDocuments(prev => 
          prev.map(d => d.id === docId ? { ...d, status: 'processing' as const } : d)
        );

        // Trigger the document ingest pipeline
        const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/document-ingest`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            deal_id: selectedDealId,
            filename: file.name,
            storage_path: storagePath,
            mime_type: file.type,
            size_bytes: file.size,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to start document processing');
        }

        const result = await response.json();
        
        // Update with actual document ID from pipeline
        setUploadedDocuments(prev => 
          prev.map(d => d.id === docId ? { 
            ...d, 
            id: result.document_id || docId,
            status: 'processing' as const 
          } : d)
        );

        toast({
          title: 'Document uploaded',
          description: `${file.name} is now being processed. Watch the magic happen!`,
        });

      } catch (error) {
        console.error('Upload error:', error);
        setUploadedDocuments(prev => 
          prev.map(d => d.id === docId ? { ...d, status: 'error' as const } : d)
        );
        toast({
          title: 'Upload failed',
          description: `Failed to upload ${file.name}`,
          variant: 'destructive',
        });
      }
    }

    setIsUploading(false);
  }, [selectedDealId, toast]);

  // Handle drag and drop
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileUpload(e.dataTransfer.files);
  }, [handleFileUpload]);

  // Load sample deal
  const handleLoadSampleDeal = useCallback(async (dealKey: string) => {
    const deal = SAMPLE_DEALS[dealKey as keyof typeof SAMPLE_DEALS];
    if (!deal) return;

    // For demo purposes, create a mock deal ID
    const mockDealId = `demo-${dealKey}-${Date.now()}`;
    setSelectedDealId(mockDealId);
    
    // Load sample data into demo store
    loadSampleDeal(dealKey);

    toast({
      title: 'Sample deal loaded',
      description: `${deal.name} ($${(deal.dealValue / 1000000).toFixed(0)}M) is ready for demo.`,
    });
  }, [loadSampleDeal, toast]);

  // Reset demo
  const handleResetDemo = useCallback(async () => {
    setIsResetting(true);
    
    // Clear state
    setSelectedDealId(null);
    setUploadedDocuments([]);
    resetDemo();

    await new Promise(resolve => setTimeout(resolve, 500));
    
    setIsResetting(false);
    toast({
      title: 'Demo reset',
      description: 'All data cleared. Ready for a fresh demo.',
    });
  }, [resetDemo, toast]);

  // Remove uploaded document
  const handleRemoveDocument = useCallback((docId: string) => {
    setUploadedDocuments(prev => prev.filter(d => d.id !== docId));
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-6 w-6 text-primary" />
                <span className="font-bold text-xl">PIVT</span>
              </div>
              
              {selectedDealId && currentDeal && (
                <>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{currentDeal.name}</span>
                    <Badge variant="secondary">
                      ${(currentDeal.purchasePrice / 1000000).toFixed(0)}M
                    </Badge>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              {/* Deal selector */}
              <Select onValueChange={handleLoadSampleDeal}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Load sample deal" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(SAMPLE_DEALS).map(([key, deal]) => (
                    <SelectItem key={key} value={key}>
                      {deal.name} (${(deal.dealValue / 1000000).toFixed(0)}M)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Reset button */}
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleResetDemo}
                disabled={isResetting}
              >
                {isResetting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                <span className="ml-2">Reset Demo</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column - Documents & Upload */}
          <div className="space-y-6">
            {/* Upload zone */}
            <div 
              className={cn(
                "border-2 border-dashed rounded-lg p-6 transition-all duration-200",
                isDragging && "border-primary bg-primary/5",
                !selectedDealId && "opacity-50 cursor-not-allowed"
              )}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.xlsx,.xls,.csv,.doc,.docx"
                className="hidden"
                onChange={(e) => handleFileUpload(e.target.files)}
                disabled={!selectedDealId}
              />
              
              <div className="text-center">
                <div className={cn(
                  "mx-auto w-12 h-12 rounded-full flex items-center justify-center mb-3",
                  isDragging ? "bg-primary/20" : "bg-muted"
                )}>
                  {isUploading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  ) : (
                    <Upload className={cn(
                      "h-6 w-6",
                      isDragging ? "text-primary" : "text-muted-foreground"
                    )} />
                  )}
                </div>
                
                <p className="font-medium mb-1">
                  {isDragging ? 'Drop files here' : 'Upload documents'}
                </p>
                <p className="text-sm text-muted-foreground mb-3">
                  Drag & drop or click to browse
                </p>
                
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={!selectedDealId || isUploading}
                >
                  <FileUp className="h-4 w-4 mr-2" />
                  Browse Files
                </Button>
              </div>
            </div>

            {/* Processing documents */}
            {uploadedDocuments.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-semibold flex items-center gap-2">
                  <Zap className="h-4 w-4 text-primary" />
                  Processing Documents
                </h3>
                {uploadedDocuments.map((doc) => (
                  <div key={doc.id} className="relative">
                    <DocumentProcessingStatus
                      documentId={doc.id}
                      filename={doc.filename}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="absolute top-2 right-2 h-6 w-6 p-0"
                      onClick={() => handleRemoveDocument(doc.id)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {/* Quick start hint */}
            {!selectedDealId && (
              <div className="bg-muted/50 rounded-lg p-4 text-center">
                <Play className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm font-medium mb-1">Ready to see the magic?</p>
                <p className="text-xs text-muted-foreground">
                  Select a sample deal above to get started
                </p>
              </div>
            )}
          </div>

          {/* Middle column - Validation Results */}
          <div className="space-y-6">
            <DiscrepancyFeed
              dealId={selectedDealId || ''}
              onViewDiscrepancy={(d) => {
                toast({
                  title: d.description,
                  description: d.impact,
                });
              }}
            />
          </div>

          {/* Right column - Readiness Score */}
          <div className="space-y-6">
            <DealReadinessScore dealId={selectedDealId || ''} />
            
            {/* Extracted data */}
            <div className="bg-card border rounded-lg p-4">
              <ExtractionResultsLive dealId={selectedDealId || ''} />
            </div>
          </div>
        </div>
      </main>

      {/* Demo script panel (floating) */}
      {selectedDealId && (
        <div className="fixed bottom-4 right-4 max-w-sm">
          <div className="bg-card border rounded-lg shadow-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="font-medium text-sm">Demo Tip</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Upload a cap table and payout schedule to see PIVT automatically detect discrepancies between them. Watch the validation results appear in real-time!
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
