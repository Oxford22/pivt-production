// /src/components/upload/GlobalUploadButton.tsx
// Global upload button with drag-and-drop for Excel and PDF files

import React, { useState, useRef, useCallback } from 'react';
import { Upload, FileSpreadsheet, FileText, X, Check, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface UploadedFile {
  file: File;
  id: string;
  status: 'pending' | 'processing' | 'success' | 'error';
  progress: number;
  type: 'excel' | 'pdf' | 'csv' | 'unknown';
  error?: string;
  result?: any;
}

interface GlobalUploadButtonProps {
  onFilesProcessed?: (results: any[]) => void;
  acceptedTypes?: string[];
  maxFiles?: number;
  maxSizeBytes?: number;
  className?: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
}

const FILE_TYPE_MAP: Record<string, 'excel' | 'pdf' | 'csv'> = {
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'excel',
  'application/vnd.ms-excel': 'excel',
  'application/vnd.ms-excel.sheet.macroEnabled.12': 'excel',
  'application/vnd.ms-excel.sheet.binary.macroEnabled.12': 'excel',
  'application/pdf': 'pdf',
  'text/csv': 'csv',
  'text/plain': 'csv',
};

const FILE_ICONS: Record<string, React.ReactNode> = {
  excel: <FileSpreadsheet className="h-5 w-5 text-green-600" />,
  pdf: <FileText className="h-5 w-5 text-red-600" />,
  csv: <FileSpreadsheet className="h-5 w-5 text-blue-600" />,
  unknown: <FileText className="h-5 w-5 text-gray-400" />,
};

export function GlobalUploadButton({
  onFilesProcessed,
  acceptedTypes = ['.xlsx', '.xls', '.xlsm', '.csv', '.pdf'],
  maxFiles = 10,
  maxSizeBytes = 50 * 1024 * 1024, // 50MB
  className,
  variant = 'default',
  size = 'default',
}: GlobalUploadButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getFileType = (file: File): 'excel' | 'pdf' | 'csv' | 'unknown' => {
    const mimeType = FILE_TYPE_MAP[file.type];
    if (mimeType) return mimeType;
    
    const ext = file.name.toLowerCase().split('.').pop();
    if (['xlsx', 'xls', 'xlsm', 'xlsb'].includes(ext || '')) return 'excel';
    if (ext === 'pdf') return 'pdf';
    if (['csv', 'tsv', 'txt'].includes(ext || '')) return 'csv';
    return 'unknown';
  };

  const validateFile = (file: File): string | null => {
    if (file.size > maxSizeBytes) {
      return `File too large (max ${Math.round(maxSizeBytes / 1024 / 1024)}MB)`;
    }
    
    const fileType = getFileType(file);
    if (fileType === 'unknown') {
      return 'Unsupported file type. Please upload Excel, CSV, or PDF files.';
    }
    
    return null;
  };

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const fileArray = Array.from(newFiles);
    
    if (files.length + fileArray.length > maxFiles) {
      alert(`Maximum ${maxFiles} files allowed`);
      return;
    }

    const uploadedFiles: UploadedFile[] = fileArray.map(file => {
      const error = validateFile(file);
      return {
        file,
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        status: error ? 'error' : 'pending',
        progress: 0,
        type: getFileType(file),
        error,
      };
    });

    setFiles(prev => [...prev, ...uploadedFiles]);
  }, [files.length, maxFiles, maxSizeBytes]);

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      addFiles(e.target.files);
    }
  };

  const processFiles = async () => {
    setIsProcessing(true);
    const results: any[] = [];

    for (const uploadedFile of files) {
      if (uploadedFile.status === 'error') continue;

      setFiles(prev => prev.map(f => 
        f.id === uploadedFile.id ? { ...f, status: 'processing', progress: 10 } : f
      ));

      try {
        // Simulate processing with progress updates
        for (let progress = 20; progress <= 90; progress += 20) {
          await new Promise(resolve => setTimeout(resolve, 200));
          setFiles(prev => prev.map(f => 
            f.id === uploadedFile.id ? { ...f, progress } : f
          ));
        }

        // Process based on file type
        let result;
        if (uploadedFile.type === 'excel' || uploadedFile.type === 'csv') {
          result = await processExcelFile(uploadedFile.file);
        } else if (uploadedFile.type === 'pdf') {
          result = await processPDFFile(uploadedFile.file);
        }

        setFiles(prev => prev.map(f => 
          f.id === uploadedFile.id ? { ...f, status: 'success', progress: 100, result } : f
        ));
        
        results.push({ file: uploadedFile.file.name, type: uploadedFile.type, result });
      } catch (error) {
        setFiles(prev => prev.map(f => 
          f.id === uploadedFile.id ? { 
            ...f, 
            status: 'error', 
            error: error instanceof Error ? error.message : 'Processing failed' 
          } : f
        ));
      }
    }

    setIsProcessing(false);
    
    if (onFilesProcessed && results.length > 0) {
      onFilesProcessed(results);
    }
  };

  const processExcelFile = async (file: File): Promise<any> => {
    // This will be replaced with actual Excel parsing
    const { parseExcelFile } = await import('@/lib/parsers/excelParser');
    return parseExcelFile(file);
  };

  const processPDFFile = async (file: File): Promise<any> => {
    // This will be replaced with actual PDF parsing
    const { parsePDFFile } = await import('@/lib/parsers/pdfParser');
    return parsePDFFile(file);
  };

  const pendingCount = files.filter(f => f.status === 'pending').length;
  const successCount = files.filter(f => f.status === 'success').length;
  const errorCount = files.filter(f => f.status === 'error').length;

  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={() => setIsOpen(true)}
        className={cn('gap-2', className)}
      >
        <Upload className="h-4 w-4" />
        Upload
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload Documents</DialogTitle>
            <DialogDescription>
              Upload Excel files (.xlsx, .xls, .csv) or PDF documents for processing.
              We'll automatically detect the document type and extract the data.
            </DialogDescription>
          </DialogHeader>

          {/* Drop Zone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              'border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors',
              isDragging 
                ? 'border-primary bg-primary/5' 
                : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50'
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={acceptedTypes.join(',')}
              onChange={handleFileSelect}
              className="hidden"
            />
            <Upload className="h-10 w-10 mx-auto text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-1">
              {isDragging ? 'Drop files here' : 'Drag & drop files here'}
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              or click to browse
            </p>
            <div className="flex justify-center gap-2">
              <Badge variant="outline" className="gap-1">
                <FileSpreadsheet className="h-3 w-3" /> Excel
              </Badge>
              <Badge variant="outline" className="gap-1">
                <FileSpreadsheet className="h-3 w-3" /> CSV
              </Badge>
              <Badge variant="outline" className="gap-1">
                <FileText className="h-3 w-3" /> PDF
              </Badge>
            </div>
          </div>

          {/* File List */}
          {files.length > 0 && (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {files.map(uploadedFile => (
                <div
                  key={uploadedFile.id}
                  className={cn(
                    'flex items-center gap-3 p-3 rounded-lg border',
                    uploadedFile.status === 'error' && 'border-red-200 bg-red-50',
                    uploadedFile.status === 'success' && 'border-green-200 bg-green-50',
                    uploadedFile.status === 'processing' && 'border-blue-200 bg-blue-50'
                  )}
                >
                  {FILE_ICONS[uploadedFile.type]}
                  
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{uploadedFile.file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(uploadedFile.file.size / 1024).toFixed(1)} KB
                    </p>
                    {uploadedFile.status === 'processing' && (
                      <Progress value={uploadedFile.progress} className="h-1 mt-1" />
                    )}
                    {uploadedFile.error && (
                      <p className="text-xs text-red-600 mt-1">{uploadedFile.error}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {uploadedFile.status === 'pending' && (
                      <Badge variant="secondary">Pending</Badge>
                    )}
                    {uploadedFile.status === 'processing' && (
                      <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                    )}
                    {uploadedFile.status === 'success' && (
                      <Check className="h-4 w-4 text-green-600" />
                    )}
                    {uploadedFile.status === 'error' && (
                      <AlertCircle className="h-4 w-4 text-red-600" />
                    )}
                    
                    {!isProcessing && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => removeFile(uploadedFile.id)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Summary and Actions */}
          {files.length > 0 && (
            <div className="flex items-center justify-between pt-4 border-t">
              <div className="flex gap-4 text-sm">
                {pendingCount > 0 && (
                  <span className="text-muted-foreground">{pendingCount} pending</span>
                )}
                {successCount > 0 && (
                  <span className="text-green-600">{successCount} processed</span>
                )}
                {errorCount > 0 && (
                  <span className="text-red-600">{errorCount} failed</span>
                )}
              </div>
              
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setFiles([]);
                    setIsOpen(false);
                  }}
                  disabled={isProcessing}
                >
                  Cancel
                </Button>
                <Button
                  onClick={processFiles}
                  disabled={isProcessing || pendingCount === 0}
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>Process {pendingCount} file{pendingCount !== 1 ? 's' : ''}</>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export default GlobalUploadButton;
