import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { DocumentVersion } from '@/lib/pe-law-firm/types';

export function useDocumentVersions(dealId?: string, documentId?: string) {
  const [versions, setVersions] = useState<DocumentVersion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const { toast } = useToast();

  const fetchVersions = useCallback(async () => {
    if (!dealId) return;
    setIsLoading(true);
    try {
      let query = supabase
        .from('deal_documents')
        .select('id, deal_id, file_name, version, parent_document_id, diff_summary, uploaded_at, uploaded_by')
        .eq('deal_id', dealId);
      
      if (documentId) {
        // Get document and its parent chain
        query = query.or(`id.eq.${documentId},parent_document_id.eq.${documentId}`);
      }

      const { data, error } = await query.order('version', { ascending: false });

      if (error) throw error;
      setVersions(data?.map(d => ({
        id: d.id,
        dealId: d.deal_id,
        fileName: d.file_name,
        version: d.version || 1,
        parentDocumentId: d.parent_document_id,
        diffSummary: d.diff_summary,
        uploadedAt: d.uploaded_at,
        uploadedBy: d.uploaded_by,
      })) || []);
    } catch (error) {
      console.error('Error fetching versions:', error);
    } finally {
      setIsLoading(false);
    }
  }, [dealId, documentId]);

  const uploadNewVersion = async (file: File, parentDocumentId: string) => {
    if (!dealId) return null;

    try {
      // Get parent document to determine version number
      const { data: parent } = await supabase
        .from('deal_documents')
        .select('file_name, version')
        .eq('id', parentDocumentId)
        .single();

      if (!parent) throw new Error('Parent document not found');

      const newVersion = (parent.version || 1) + 1;
      const filePath = `${dealId}/${Date.now()}_v${newVersion}_${file.name}`;

      // Upload file
      const { error: uploadError } = await supabase.storage
        .from('deal-documents')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // Get current user
      const { data: userData } = await supabase.auth.getUser();

      // Create document record
      const { data: doc, error: docError } = await supabase.from('deal_documents').insert({
        deal_id: dealId,
        file_name: file.name,
        file_path: filePath,
        file_type: file.type,
        file_size: file.size,
        uploaded_by: userData.user?.id,
        version: newVersion,
        parent_document_id: parentDocumentId,
      }).select().single();

      if (docError) throw docError;

      toast({ title: 'Success', description: `Version ${newVersion} uploaded` });
      fetchVersions();
      return doc;
    } catch (error) {
      console.error('Error uploading version:', error);
      toast({ title: 'Error', description: 'Failed to upload new version', variant: 'destructive' });
      return null;
    }
  };

  const compareVersions = async (versionAId: string, versionBId: string) => {
    setIsComparing(true);
    try {
      const { data, error } = await supabase.functions.invoke('compare-document-versions', {
        body: { versionAId, versionBId },
      });

      if (error) throw error;

      // Store diff summary
      await supabase.from('deal_documents').update({
        diff_summary: data.diffSummary,
      }).eq('id', versionBId);

      fetchVersions();
      return data;
    } catch (error) {
      console.error('Error comparing versions:', error);
      toast({ title: 'Error', description: 'Failed to compare versions', variant: 'destructive' });
      return null;
    } finally {
      setIsComparing(false);
    }
  };

  const getVersionHistory = (docId: string): DocumentVersion[] => {
    const chain: DocumentVersion[] = [];
    let current = versions.find(v => v.id === docId);
    
    while (current) {
      chain.push(current);
      current = current.parentDocumentId 
        ? versions.find(v => v.id === current!.parentDocumentId)
        : undefined;
    }
    
    return chain;
  };

  const revertToVersion = async (versionId: string) => {
    try {
      const version = versions.find(v => v.id === versionId);
      if (!version) return;

      // Get file from storage
      const { data: file, error: downloadError } = await supabase.storage
        .from('deal-documents')
        .download(version.id);

      if (downloadError) throw downloadError;

      // Find the latest version to use as parent
      const latest = versions.reduce((max, v) => 
        v.fileName === version.fileName && (v.version || 1) > (max.version || 1) ? v : max
      , version);

      // Upload as new version
      const blob = new Blob([file], { type: 'application/octet-stream' });
      const fileObj = new File([blob], version.fileName);
      
      await uploadNewVersion(fileObj, latest.id);
      toast({ title: 'Success', description: `Reverted to version ${version.version}` });
    } catch (error) {
      console.error('Error reverting:', error);
      toast({ title: 'Error', description: 'Failed to revert version', variant: 'destructive' });
    }
  };

  useEffect(() => {
    fetchVersions();
  }, [fetchVersions]);

  // Group by base document name
  const byDocument = versions.reduce((acc, v) => {
    const baseName = v.fileName.replace(/_v\d+/, '');
    if (!acc[baseName]) acc[baseName] = [];
    acc[baseName].push(v);
    return acc;
  }, {} as Record<string, DocumentVersion[]>);

  return {
    versions,
    byDocument,
    isLoading,
    isComparing,
    uploadNewVersion,
    compareVersions,
    getVersionHistory,
    revertToVersion,
    refresh: fetchVersions,
  };
}
