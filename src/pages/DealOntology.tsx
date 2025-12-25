import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  Node,
  Edge,
  MarkerType,
  Position,
  BackgroundVariant,
  Panel,
  SelectionMode,
  useReactFlow,
  ReactFlowProvider,
  getNodesBounds,
  getViewportForBounds,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { toPng, toSvg } from 'html-to-image';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, Filter, Zap, Sparkles, ArrowLeft, Share2, Download, 
  LayoutGrid, GitBranch, CircleDot, Maximize2, RefreshCw,
  Eye, EyeOff, ChevronDown, Route, GitCompare, Image, FileCode, Bookmark, X
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { OntologyObjectInspector } from '@/components/ontology/OntologyObjectInspector';
import { OntologyNewtonChat } from '@/components/ontology/OntologyNewtonChat';
import { ImpactAnalysisPanel } from '@/components/ontology/ImpactAnalysisPanel';
import { NodeContextMenu } from '@/components/ontology/NodeContextMenu';
import { ComparisonPanel } from '@/components/ontology/ComparisonPanel';
import { MoneyFlowSankey } from '@/components/ontology/MoneyFlowSankey';
import { WhatIfSimulator } from '@/components/ontology/WhatIfSimulator';
import { OntologyFilterPanel, getDefaultFilters } from '@/components/ontology/OntologyFilterPanel';
import { SavedViewsPanel } from '@/components/ontology/SavedViewsPanel';
import type { OntologyFilters } from '@/components/ontology/OntologyFilterPanel';
import { useOntology } from '@/hooks/useOntology';
import { usePathTracing } from '@/hooks/usePathTracing';
import { useSavedViews } from '@/hooks/useSavedViews';
import type { OntologyObject, ObjectType } from '@/lib/ontology/types';
import { getLayoutedElements } from '@/components/lineage/layoutUtils';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { 
  DealNode, 
  RecipientNode, 
  DocumentNode, 
  BankAccountNode, 
  WaterfallTierNode, 
  DiscrepancyNode, 
  EscrowNode,
  PartyNode,
  nodeTypes as customNodeTypes 
} from '@/components/ontology/nodes';

type ViewMode = 'ontology' | 'recipients' | 'documents' | 'money-flow' | 'discrepancies' | 'verification';
type LayoutMode = 'hierarchical' | 'radial' | 'force' | 'lr';

const objectTypeColors: Record<ObjectType, string> = {
  deal: '#3b82f6',
  party: '#8b5cf6',
  recipient: '#22c55e',
  bank_account: '#f59e0b',
  document: '#06b6d4',
  data_point: '#6366f1',
  waterfall: '#ec4899',
  waterfall_tier: '#f43f5e',
  escrow: '#d97706',
  discrepancy: '#ef4444',
  calculation: '#f97316',
};

const objectTypeLabels: Record<ObjectType, string> = {
  deal: 'Deal',
  party: 'Party',
  recipient: 'Recipient',
  bank_account: 'Bank Account',
  document: 'Document',
  data_point: 'Data Point',
  waterfall: 'Waterfall',
  waterfall_tier: 'Tier',
  escrow: 'Escrow',
  discrepancy: 'Discrepancy',
  calculation: 'Calculation',
};

const getNodeLabel = (obj: OntologyObject): string => {
  switch (obj.type) {
    case 'deal': return obj.name;
    case 'party': return obj.name;
    case 'recipient': return obj.legalName;
    case 'bank_account': return obj.bankName || 'Bank';
    case 'document': return obj.filename;
    case 'data_point': return `${obj.fieldName}`;
    case 'waterfall_tier': return obj.tierName;
    case 'discrepancy': return obj.description.substring(0, 20) + '...';
    case 'calculation': return obj.calculationType;
    default: return obj.id.substring(0, 8);
  }
};

function DealOntologyContent() {
  const { dealId } = useParams<{ dealId: string }>();
  const navigate = useNavigate();
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { getNodes } = useReactFlow();
  const [isExporting, setIsExporting] = useState(false);
  
  // All deals for selector
  const [allDeals, setAllDeals] = useState<Array<{ id: string; name: string }>>([]);
  
  // Fetch all deals for the selector
  useEffect(() => {
    const fetchDeals = async () => {
      const { data } = await supabase
        .from('deals')
        .select('id, name')
        .order('created_at', { ascending: false });
      if (data) setAllDeals(data);
    };
    fetchDeals();
  }, []);
  
  const handleDealChange = (newDealId: string) => {
    navigate(`/ontology/${newDealId}`);
  };
  
  const {
    objects,
    relationships,
    indexes,
    isLoading,
    loadingProgress,
    error,
    getRelationships,
    getLineage,
    getImpactRadius,
    findObjectById,
    searchObjects,
    refresh,
    cancelLoading,
  } = useOntology(dealId);

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedObject, setSelectedObject] = useState<OntologyObject | null>(null);
  const [selectedObjects, setSelectedObjects] = useState<OntologyObject[]>([]);
  const [showComparison, setShowComparison] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedObjects, setHighlightedObjects] = useState<Set<string>>(new Set());
  const [showImpactPanel, setShowImpactPanel] = useState(false);
  const [showWhatIf, setShowWhatIf] = useState(false);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [showSavedViews, setShowSavedViews] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<OntologyFilters>(getDefaultFilters());
  const [viewMode, setViewMode] = useState<ViewMode>('ontology');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('hierarchical');
  const [visibleTypes, setVisibleTypes] = useState<Set<ObjectType>>(
    new Set(['deal', 'party', 'recipient', 'document', 'waterfall_tier', 'discrepancy', 'bank_account', 'escrow'])
  );

  // Saved views hook
  const { savedViews, saveView, deleteView, renameView } = useSavedViews(dealId);

  // Context menu state
  const [contextMenu, setContextMenu] = useState<{
    isOpen: boolean;
    position: { x: number; y: number };
    nodeId: string;
    nodeType: string;
    nodeLabel: string;
  }>({
    isOpen: false,
    position: { x: 0, y: 0 },
    nodeId: '',
    nodeType: '',
    nodeLabel: '',
  });

  // Newton chat ref for asking questions
  const [newtonQuery, setNewtonQuery] = useState<string>('');

  // Path tracing hook
  const {
    isTracing,
    tracedPath,
    traceFullPath,
    resetTracing,
    isPathTraced,
  } = usePathTracing({
    onNodesChange: (updater) => setNodes(updater),
    onEdgesChange: (updater) => setEdges(updater),
    relationships,
  });

  // Build graph from ontology data
  useEffect(() => {
    const allObjects: OntologyObject[] = [];
    
    Object.entries(objects).forEach(([key, typeObjects]) => {
      Object.values(typeObjects as Record<string, OntologyObject>).forEach((obj) => {
        if (visibleTypes.has(obj.type)) {
          allObjects.push(obj);
        }
      });
    });

    // Filter by search
    const filteredObjects = searchQuery
      ? allObjects.filter(obj => {
          const label = getNodeLabel(obj).toLowerCase();
          return label.includes(searchQuery.toLowerCase());
        })
      : allObjects;

    // Apply advanced filters
    let advancedFilteredObjects = filteredObjects;
    
    // Verification status filter
    if (advancedFilters) {
      advancedFilteredObjects = advancedFilteredObjects.filter(obj => {
        // Check verification status for recipients and documents
        if ('verificationStatus' in obj || 'isVerified' in obj) {
          const status = (obj as any).verificationStatus || 
            ((obj as any).isVerified ? 'verified' : 'unverified');
          
          if (status === 'verified' && !advancedFilters.verificationStatus.verified) return false;
          if (status === 'pending' && !advancedFilters.verificationStatus.pending) return false;
          if (status === 'discrepancy' && !advancedFilters.verificationStatus.discrepancy) return false;
          if (!status || status === 'unverified') {
            if (!advancedFilters.verificationStatus.unverified) return false;
          }
        }
        
        // Amount range filter
        if (advancedFilters.amountRange.enabled) {
          const amount = (obj as any).amount || (obj as any).netAmount || (obj as any).grossAmount || (obj as any).totalAmount || 0;
          if (amount < advancedFilters.amountRange.min || amount > advancedFilters.amountRange.max) {
            return false;
          }
        }
        
        // Date range filter
        if (advancedFilters.dateRange.enabled) {
          const dateFields = ['createdAt', 'created_at', 'closingDate', 'uploadedAt'];
          let objDate: Date | null = null;
          
          for (const field of dateFields) {
            if ((obj as any)[field]) {
              objDate = new Date((obj as any)[field]);
              break;
            }
          }
          
          if (objDate) {
            if (advancedFilters.dateRange.start && objDate < advancedFilters.dateRange.start) {
              return false;
            }
            if (advancedFilters.dateRange.end && objDate > advancedFilters.dateRange.end) {
              return false;
            }
          }
        }
        
        return true;
      });
    }

    // Filter by view mode
    let viewFilteredObjects = advancedFilteredObjects;
    if (viewMode === 'recipients') {
      viewFilteredObjects = advancedFilteredObjects.filter(obj => 
        ['recipient', 'deal', 'bank_account', 'waterfall_tier'].includes(obj.type)
      );
    } else if (viewMode === 'documents') {
      viewFilteredObjects = advancedFilteredObjects.filter(obj => 
        ['document', 'deal', 'data_point'].includes(obj.type)
      );
    } else if (viewMode === 'discrepancies') {
      viewFilteredObjects = advancedFilteredObjects.filter(obj => 
        ['discrepancy', 'deal', 'recipient', 'document'].includes(obj.type)
      );
    }

    // Create nodes with custom types
    const graphNodes: Node[] = viewFilteredObjects.map((obj) => {
      const isHighlighted = highlightedObjects.has(obj.id);
      const isSelected = selectedObject?.id === obj.id;
      const isMultiSelected = selectedObjects.some(so => so.id === obj.id);
      
      return {
        id: obj.id,
        type: obj.type === 'waterfall_tier' ? 'waterfallTier' : 
              obj.type === 'bank_account' ? 'bankAccount' : obj.type,
        position: { x: 0, y: 0 },
        data: {
          ...obj,
          label: getNodeLabel(obj),
          isHighlighted,
          isSelected: isSelected || isMultiSelected,
          onShowImpact: () => {
            setSelectedObject(obj);
            setShowImpactPanel(true);
          },
        },
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        selected: isMultiSelected,
      };
    });

    // Create edges from visible relationships
    const visibleNodeIds = new Set(viewFilteredObjects.map(o => o.id));
    const graphEdges: Edge[] = relationships
      .filter(rel => visibleNodeIds.has(rel.fromId) && visibleNodeIds.has(rel.toId))
      .map(rel => {
        const isConflict = rel.relationshipType.includes('CONFLICT');
        const isDiscrepancy = rel.relationshipType.includes('DISCREPANCY');
        const isPayment = rel.relationshipType.includes('DISTRIBUTES') || rel.relationshipType.includes('RECEIVES');
        
        return {
          id: rel.id,
          source: rel.fromId,
          target: rel.toId,
          animated: isConflict || isDiscrepancy,
          style: {
            stroke: isConflict || isDiscrepancy ? '#ef4444' : 
                   isPayment ? '#22c55e' : '#94a3b8',
            strokeWidth: isPayment ? 2.5 : 1.5,
            strokeDasharray: rel.relationshipType.includes('MENTIONED') ? '5,5' : undefined,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: isConflict || isDiscrepancy ? '#ef4444' : 
                   isPayment ? '#22c55e' : '#94a3b8',
          },
          label: rel.relationshipType.replace(/_/g, ' '),
          labelStyle: {
            fontSize: 9,
            fill: '#64748b',
            fontWeight: 500,
          },
          labelBgStyle: {
            fill: '#ffffff',
            fillOpacity: 0.9,
          },
          labelBgPadding: [4, 2] as [number, number],
          labelBgBorderRadius: 4,
        };
      });

    // Apply layout
    const direction = layoutMode === 'lr' ? 'LR' : 
                     layoutMode === 'hierarchical' ? 'TB' : 'LR';
    
    const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(
      graphNodes,
      graphEdges,
      { direction, nodeWidth: 220, nodeHeight: 100 }
    );

    setNodes(layoutedNodes);
    setEdges(layoutedEdges);
  }, [objects, relationships, visibleTypes, searchQuery, viewMode, layoutMode, highlightedObjects, selectedObject, selectedObjects, advancedFilters, setNodes, setEdges]);

  const handleNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
    const obj = findObjectById(node.id);
    if (!obj) return;
    
    // Shift+Click for multi-select
    if (event.shiftKey) {
      setSelectedObjects(prev => {
        const isAlreadySelected = prev.some(o => o.id === obj.id);
        if (isAlreadySelected) {
          return prev.filter(o => o.id !== obj.id);
        }
        return [...prev, obj];
      });
      // Close single object inspector when multi-selecting
      setSelectedObject(null);
      setShowImpactPanel(false);
    } else {
      // Regular click - single select
      setSelectedObject(obj);
      setSelectedObjects([]);
      setShowComparison(false);
      setShowImpactPanel(false);
    }
  }, [findObjectById]);

  const handleNodeContextMenu = useCallback((event: React.MouseEvent, node: Node) => {
    event.preventDefault();
    const obj = findObjectById(node.id);
    if (obj) {
      const nodeLabel = getNodeLabel(obj);
      setContextMenu({
        isOpen: true,
        position: { x: event.clientX, y: event.clientY },
        nodeId: node.id,
        nodeType: obj.type,
        nodeLabel,
      });
    }
  }, [findObjectById]);

  const closeContextMenu = useCallback(() => {
    setContextMenu(prev => ({ ...prev, isOpen: false }));
  }, []);

  const handleContextViewDetails = useCallback((nodeId: string) => {
    const obj = findObjectById(nodeId);
    if (obj) {
      setSelectedObject(obj);
      setShowImpactPanel(false);
    }
  }, [findObjectById]);

  const handleContextShowImpact = useCallback((nodeId: string) => {
    const obj = findObjectById(nodeId);
    if (obj) {
      setSelectedObject(obj);
      setShowImpactPanel(true);
    }
  }, [findObjectById]);

  const handleContextAskNewton = useCallback((nodeId: string, nodeLabel: string) => {
    setNewtonQuery(`Tell me about "${nodeLabel}" and its connections in this deal.`);
    toast.success('Query sent to Newton', {
      description: 'Check the Newton chat panel for the response.',
    });
  }, []);

  const handleContextFlagForReview = useCallback((nodeId: string) => {
    toast.success('Flagged for review', {
      description: 'This item has been flagged for manual review.',
    });
  }, []);

  const handleNavigate = useCallback((objectId: string, objectType: string) => {
    const obj = findObjectById(objectId);
    if (obj) {
      setSelectedObject(obj);
    }
  }, [findObjectById]);

  const toggleType = (type: ObjectType) => {
    setVisibleTypes(prev => {
      const next = new Set(prev);
      if (next.has(type)) {
        next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  };

  const selectedRelationships = useMemo(() => {
    if (!selectedObject) return [];
    return getRelationships(selectedObject.id, 'both');
  }, [selectedObject, getRelationships]);

  const selectedLineage = useMemo(() => {
    if (!selectedObject) return undefined;
    return getLineage(selectedObject.id);
  }, [selectedObject, getLineage]);

  const selectedImpact = useMemo(() => {
    if (!selectedObject) return undefined;
    return getImpactRadius(selectedObject.id);
  }, [selectedObject, getImpactRadius]);

  const totalObjects = Object.values(objects).reduce(
    (sum, typeObjs) => sum + Object.keys(typeObjs).length,
    0
  );

  const dealName = useMemo(() => {
    const deals = (objects as any).deal || (objects as any).deals || {};
    const dealObj = Object.values(deals)[0] as OntologyObject | undefined;
    return dealObj && 'name' in dealObj ? (dealObj as any).name : 'Deal Ontology';
  }, [objects]);

  // Export functions
  const downloadImage = useCallback((dataUrl: string, filename: string) => {
    const a = document.createElement('a');
    a.setAttribute('download', filename);
    a.setAttribute('href', dataUrl);
    a.click();
  }, []);

  const handleExportPng = useCallback(async () => {
    if (!reactFlowWrapper.current) return;
    
    setIsExporting(true);
    toast.info('Generating PNG...', { duration: 2000 });
    
    try {
      const flowElement = reactFlowWrapper.current.querySelector('.react-flow') as HTMLElement;
      if (!flowElement) throw new Error('Flow element not found');
      
      const dataUrl = await toPng(flowElement, {
        backgroundColor: '#f8fafc',
        width: flowElement.offsetWidth * 2,
        height: flowElement.offsetHeight * 2,
        style: {
          transform: 'scale(2)',
          transformOrigin: 'top left',
        },
      });
      
      const filename = `${dealName.replace(/\s+/g, '_')}_ontology_${new Date().toISOString().split('T')[0]}.png`;
      downloadImage(dataUrl, filename);
      toast.success('PNG exported successfully!');
    } catch (error) {
      console.error('Export failed:', error);
      toast.error('Failed to export PNG');
    } finally {
      setIsExporting(false);
    }
  }, [dealName, downloadImage]);

  const handleExportSvg = useCallback(async () => {
    if (!reactFlowWrapper.current) return;
    
    setIsExporting(true);
    toast.info('Generating SVG...', { duration: 2000 });
    
    try {
      const flowElement = reactFlowWrapper.current.querySelector('.react-flow') as HTMLElement;
      if (!flowElement) throw new Error('Flow element not found');
      
      const dataUrl = await toSvg(flowElement, {
        backgroundColor: '#f8fafc',
      });
      
      const filename = `${dealName.replace(/\s+/g, '_')}_ontology_${new Date().toISOString().split('T')[0]}.svg`;
      downloadImage(dataUrl, filename);
      toast.success('SVG exported successfully!');
    } catch (error) {
      console.error('Export failed:', error);
      toast.error('Failed to export SVG');
    } finally {
      setIsExporting(false);
    }
  }, [dealName, downloadImage]);

  const handleCancelLoading = useCallback(() => {
    cancelLoading();
    navigate('/deals');
  }, [cancelLoading, navigate]);

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-6 max-w-sm w-full px-6">
          <div className="relative">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/25">
              <Share2 className="h-8 w-8 text-primary-foreground animate-pulse" />
            </div>
            <button
              onClick={handleCancelLoading}
              className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-secondary hover:bg-muted flex items-center justify-center transition-colors"
              title="Cancel and go back"
            >
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>
          
          <div className="space-y-2">
            <p className="text-foreground font-medium">Loading ontology graph...</p>
            <p className="text-sm text-muted-foreground">{loadingProgress}% complete</p>
          </div>
          
          {/* Progress bar */}
          <div className="w-full bg-secondary rounded-full h-2 overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-300 ease-out"
              style={{ width: `${loadingProgress}%` }}
            />
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={handleCancelLoading}
            className="gap-2"
          >
            <X className="h-4 w-4" />
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  if (error) {
    const isAuthError = error.toLowerCase().includes('sign in');
    const isNetworkError = error.toLowerCase().includes('network') || error.toLowerCase().includes('fetch');
    
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4 max-w-md">
          <div className="w-12 h-12 mx-auto rounded-xl bg-destructive/10 flex items-center justify-center">
            <Share2 className="h-6 w-6 text-destructive" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">Unable to Load Ontology</h2>
          <p className="text-muted-foreground">{error}</p>
          {isNetworkError && (
            <p className="text-sm text-muted-foreground">
              This may be a temporary connection issue. Please try again.
            </p>
          )}
          <div className="flex gap-2 justify-center flex-wrap">
            <Button variant="outline" onClick={() => navigate('/deals')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Deals
            </Button>
            {isAuthError ? (
              <Button onClick={() => navigate('/auth')}>
                Sign In
              </Button>
            ) : (
              <Button onClick={refresh}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-slate-50">
      {/* Top Navigation Bar */}
      <header className="h-14 border-b border-slate-200 bg-white/80 backdrop-blur-xl flex items-center justify-between px-4 z-50">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate('/deals')}
            className="gap-2 text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div className="h-6 w-px bg-slate-200" />
          
          {/* Deal Selector */}
          <Select value={dealId || ''} onValueChange={handleDealChange}>
            <SelectTrigger className="w-64 h-9 bg-slate-50 border-slate-200">
              <div className="flex flex-col items-start">
                <span className="text-xs text-slate-500">Viewing Deal</span>
                <SelectValue placeholder="Select a deal" />
              </div>
            </SelectTrigger>
            <SelectContent>
              {allDeals.map((deal) => (
                <SelectItem key={deal.id} value={deal.id}>
                  {deal.name}
                </SelectItem>
              ))}
              {allDeals.length === 0 && (
                <div className="px-2 py-1.5 text-sm text-slate-500">No deals found</div>
              )}
            </SelectContent>
          </Select>
          
          <p className="text-xs text-slate-500">Ontology Explorer</p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
            <CircleDot className="h-3 w-3 mr-1" />
            Live
          </Badge>
          <Button variant="ghost" size="icon" onClick={refresh} disabled={isExporting}>
            <RefreshCw className="h-4 w-4" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" disabled={isExporting}>
                {isExporting ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>Export Graph</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleExportPng} className="gap-2 cursor-pointer">
                <Image className="h-4 w-4" />
                Export as PNG
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportSvg} className="gap-2 cursor-pointer">
                <FileCode className="h-4 w-4" />
                Export as SVG
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="ghost" size="icon">
            <Maximize2 className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* Toolbar */}
      <div className="h-12 border-b border-slate-200 bg-white/60 backdrop-blur-sm flex items-center gap-3 px-4">
        {/* Search */}
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search nodes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-8 bg-slate-100/80 border-slate-200 text-sm"
          />
        </div>

        <div className="h-6 w-px bg-slate-200" />

        {/* View Mode */}
        <Select value={viewMode} onValueChange={(v) => setViewMode(v as ViewMode)}>
          <SelectTrigger className="w-40 h-8 text-sm">
            <SelectValue placeholder="View" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ontology">Full Ontology</SelectItem>
            <SelectItem value="recipients">Recipients Only</SelectItem>
            <SelectItem value="documents">Document Lineage</SelectItem>
            <SelectItem value="money-flow">Money Flow</SelectItem>
            <SelectItem value="discrepancies">Discrepancies</SelectItem>
            <SelectItem value="verification">Verification Status</SelectItem>
          </SelectContent>
        </Select>

        {/* Layout Mode */}
        <Select value={layoutMode} onValueChange={(v) => setLayoutMode(v as LayoutMode)}>
          <SelectTrigger className="w-36 h-8 text-sm">
            <SelectValue placeholder="Layout" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="hierarchical">Hierarchical</SelectItem>
            <SelectItem value="lr">Left to Right</SelectItem>
            <SelectItem value="radial">Radial</SelectItem>
            <SelectItem value="force">Force-Directed</SelectItem>
          </SelectContent>
        </Select>

        {/* Type Filter */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-8 gap-2">
              <Filter className="h-3.5 w-3.5" />
              Filter Types
              <ChevronDown className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52">
            <DropdownMenuLabel>Object Types</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {(Object.keys(objectTypeLabels) as ObjectType[]).map((type) => (
              <DropdownMenuCheckboxItem
                key={type}
                checked={visibleTypes.has(type)}
                onCheckedChange={() => toggleType(type)}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: objectTypeColors[type] }}
                  />
                  {objectTypeLabels[type]}
                </div>
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* What-If Simulator Button */}
        <Button 
          variant={showWhatIf ? "default" : "outline"}
          size="sm" 
          className={cn(
            "h-8 gap-2",
            showWhatIf && "bg-amber-500 hover:bg-amber-600"
          )}
          onClick={() => setShowWhatIf(!showWhatIf)}
        >
          <Zap className="h-3.5 w-3.5" />
          What-If
        </Button>

        {/* Advanced Filters Button */}
        <Button 
          variant={showFilterPanel ? "default" : "outline"}
          size="sm" 
          className={cn(
            "h-8 gap-2",
            showFilterPanel && "bg-blue-500 hover:bg-blue-600"
          )}
          onClick={() => { setShowFilterPanel(!showFilterPanel); setShowSavedViews(false); }}
        >
          <Filter className="h-3.5 w-3.5" />
          Filters
        </Button>

        {/* Saved Views Button */}
        <Button 
          variant={showSavedViews ? "default" : "outline"}
          size="sm" 
          className={cn(
            "h-8 gap-2",
            showSavedViews && "bg-amber-500 hover:bg-amber-600"
          )}
          onClick={() => { setShowSavedViews(!showSavedViews); setShowFilterPanel(false); }}
        >
          <Bookmark className="h-3.5 w-3.5" />
          Views
          {savedViews.length > 0 && (
            <Badge variant="secondary" className="h-4 px-1.5 text-[10px] bg-white/20">
              {savedViews.length}
            </Badge>
          )}
        </Button>

        <div className="flex-1" />

        {/* Multi-Select Indicator & Compare Button */}
        {selectedObjects.length > 0 && (
          <div className="flex items-center gap-2">
            <Badge 
              variant="outline" 
              className="bg-purple-50 text-purple-700 border-purple-200 gap-1.5"
            >
              <GitCompare className="h-3 w-3" />
              {selectedObjects.length} selected
            </Badge>
            {selectedObjects.length >= 2 && (
              <Button 
                size="sm" 
                className="h-7 px-3 text-xs gap-1.5 bg-purple-600 hover:bg-purple-700"
                onClick={() => setShowComparison(true)}
              >
                <GitCompare className="h-3.5 w-3.5" />
                Compare Selected
              </Button>
            )}
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-7 px-2 text-xs text-slate-500"
              onClick={() => setSelectedObjects([])}
            >
              Clear
            </Button>
          </div>
        )}

        {/* Path Tracing Indicator */}
        {isPathTraced && (
          <div className="flex items-center gap-2">
            <Badge 
              variant="outline" 
              className={`bg-blue-50 text-blue-700 border-blue-200 gap-1.5 ${isTracing ? 'animate-pulse' : ''}`}
            >
              <Route className="h-3 w-3" />
              {isTracing ? 'Tracing...' : `${tracedPath.length} nodes traced`}
            </Badge>
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-7 px-2 text-xs text-slate-500"
              onClick={resetTracing}
            >
              Clear
            </Button>
          </div>
        )}

        {/* Stats & Hint */}
        <div className="flex items-center gap-4 text-xs text-slate-500 font-medium">
          {selectedObjects.length === 0 && (
            <span className="text-slate-400 italic">
              Shift+Click to multi-select
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-blue-500" />
            {totalObjects} objects
          </span>
          <span className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-slate-400" />
            {relationships.length} relationships
          </span>
        </div>
      </div>

      {/* Legend Bar */}
      <div className="h-10 border-b border-slate-200 bg-white/40 flex items-center gap-2 px-4 overflow-x-auto">
        {(Object.keys(objectTypeLabels) as ObjectType[])
          .filter(type => visibleTypes.has(type))
          .map((type) => (
            <Badge
              key={type}
              variant="outline"
              className="shrink-0 h-6 text-xs font-medium cursor-pointer hover:bg-slate-100 transition-colors"
              style={{
                borderColor: objectTypeColors[type],
                color: objectTypeColors[type],
                backgroundColor: `${objectTypeColors[type]}08`,
              }}
              onClick={() => toggleType(type)}
            >
              <div
                className="w-2 h-2 rounded-full mr-1.5"
                style={{ backgroundColor: objectTypeColors[type] }}
              />
              {objectTypeLabels[type]}
            </Badge>
          ))}
      </div>

      {/* Main Content */}
      <div className="flex-1 relative" ref={reactFlowWrapper}>
        {/* Money Flow Sankey View */}
        {viewMode === 'money-flow' ? (
          <MoneyFlowSankey
            objects={objects}
            onSelectTier={(tierId) => {
              const tier = findObjectById(tierId);
              if (tier) {
                setSelectedObject(tier);
                setViewMode('ontology');
              }
            }}
            onSelectRecipient={(recipientId) => {
              const recipient = findObjectById(recipientId);
              if (recipient) {
                setSelectedObject(recipient);
                setViewMode('ontology');
              }
            }}
          />
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={handleNodeClick}
            onNodeContextMenu={handleNodeContextMenu}
            nodeTypes={customNodeTypes}
            fitView
            minZoom={0.1}
            maxZoom={2}
            defaultEdgeOptions={{
              type: 'smoothstep',
            }}
            proOptions={{ hideAttribution: true }}
          >
            <Background 
              variant={BackgroundVariant.Dots} 
              gap={24} 
              size={1.5}
              color="#cbd5e1"
            />
            <Controls 
              className="bg-white/90 backdrop-blur-sm border border-slate-200 rounded-xl shadow-lg"
              showInteractive={false}
            />
            <MiniMap
              nodeColor={(node) => objectTypeColors[(node.data as any).type] || '#64748b'}
              maskColor="rgba(248, 250, 252, 0.8)"
              style={{ 
                background: '#ffffff',
                borderRadius: 12,
                border: '1px solid #e2e8f0',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)',
              }}
              className="!bottom-4 !right-4"
            />
          </ReactFlow>
        )}

        {/* Node Context Menu */}
        <NodeContextMenu
          isOpen={contextMenu.isOpen}
          position={contextMenu.position}
          nodeId={contextMenu.nodeId}
          nodeType={contextMenu.nodeType}
          nodeLabel={contextMenu.nodeLabel}
          onClose={closeContextMenu}
          onTraceUpstream={(id) => traceFullPath(id, 'upstream')}
          onTraceDownstream={(id) => traceFullPath(id, 'downstream')}
          onTraceFullPath={(id) => traceFullPath(id, 'both')}
          onShowImpact={handleContextShowImpact}
          onAskNewton={handleContextAskNewton}
          onFlagForReview={handleContextFlagForReview}
          onViewDetails={handleContextViewDetails}
        />

        {/* Advanced Filter Panel */}
        <OntologyFilterPanel
          isOpen={showFilterPanel}
          onClose={() => setShowFilterPanel(false)}
          filters={advancedFilters}
          onFiltersChange={setAdvancedFilters}
          maxAmount={10000000}
        />

        {/* Saved Views Panel */}
        <SavedViewsPanel
          isOpen={showSavedViews}
          onClose={() => setShowSavedViews(false)}
          savedViews={savedViews}
          onSaveView={(name) => {
            saveView(name, advancedFilters, viewMode, layoutMode, visibleTypes);
            toast.success('View saved', { description: `"${name}" has been saved` });
          }}
          onLoadView={(view) => {
            setAdvancedFilters(view.filters);
            setViewMode(view.viewMode as ViewMode);
            setLayoutMode(view.layoutMode as LayoutMode);
            setVisibleTypes(new Set(view.visibleTypes as ObjectType[]));
            toast.success('View loaded', { description: `"${view.name}" applied` });
            setShowSavedViews(false);
          }}
          onDeleteView={(viewId) => {
            deleteView(viewId);
            toast.success('View deleted');
          }}
          onRenameView={renameView}
          currentViewMode={viewMode}
          currentLayoutMode={layoutMode}
        />

        {/* Object Inspector Panel */}
        <AnimatePresence>
          {selectedObject && !showImpactPanel && (
            <OntologyObjectInspector
              object={selectedObject}
              relationships={selectedRelationships}
              lineage={selectedLineage}
              impact={selectedImpact}
              onClose={() => {
                setSelectedObject(null);
                resetTracing();
              }}
              onNavigate={handleNavigate}
              onShowImpact={() => setShowImpactPanel(true)}
              onTracePath={traceFullPath}
              isTracing={isTracing}
              onResetTrace={resetTracing}
            />
          )}
        </AnimatePresence>

        {/* Impact Analysis Panel */}
        <AnimatePresence>
          {showImpactPanel && selectedObject && dealId && (
            <ImpactAnalysisPanel
              object={selectedObject}
              dealId={dealId}
              onClose={() => setShowImpactPanel(false)}
              onHighlightObjects={(ids) => setHighlightedObjects(new Set(ids))}
            />
          )}
        </AnimatePresence>

        {/* Newton Ontology Chat */}
        {dealId && (
          <OntologyNewtonChat
            dealId={dealId}
            onHighlightObjects={(ids) => setHighlightedObjects(new Set(ids))}
            onSelectObject={(id) => {
              const obj = findObjectById(id);
              if (obj) setSelectedObject(obj);
            }}
            initialQuery={newtonQuery}
          />
        )}

        {/* Comparison Panel */}
        <AnimatePresence>
          {showComparison && selectedObjects.length >= 2 && (
            <ComparisonPanel
              objects={selectedObjects}
              onClose={() => setShowComparison(false)}
              onRemoveObject={(id) => {
                setSelectedObjects(prev => prev.filter(o => o.id !== id));
              }}
              onClearAll={() => {
                setSelectedObjects([]);
                setShowComparison(false);
              }}
            />
          )}
        </AnimatePresence>

        {/* What-If Simulator */}
        <AnimatePresence>
          {showWhatIf && (
            <WhatIfSimulator
              isOpen={showWhatIf}
              onClose={() => setShowWhatIf(false)}
              objects={objects}
              onHighlightImpacted={(ids) => setHighlightedObjects(new Set(ids))}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// Wrap with ReactFlowProvider for export functionality
export default function DealOntology() {
  return (
    <ReactFlowProvider>
      <DealOntologyContent />
    </ReactFlowProvider>
  );
}
