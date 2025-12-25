import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  Node,
  Edge,
  ConnectionMode,
  MarkerType,
  BackgroundVariant,
  Panel,
  ReactFlowProvider,
  useReactFlow
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { toPng, toSvg } from 'html-to-image';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, Building2, Lock, Download, Share2, Loader2, FlaskConical, 
  ChevronDown, X, GitBranch, Search, Filter, RefreshCw, Image, FileCode,
  Eye, LayoutGrid, Zap
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';

import { nodeTypes } from './LineageNodes';
import { LineageLegend } from './LineageLegend';
import { DetailPanel } from './DetailPanel';
import { WhatIfPanel, ScenarioModification } from './WhatIfPanel';
import { getLayoutedElements, findAffectedNodes } from './layoutUtils';
import { LineageNode, LineageEdge, VerificationStatus } from './types';
import { useLineageData, ObjectType } from '@/hooks/useLineageData';
import { cn } from '@/lib/utils';

type ViewMode = 'full' | 'recipients' | 'documents' | 'discrepancies' | 'tiers';
type LayoutMode = 'hierarchical' | 'lr';

const objectTypeColors: Record<string, string> = {
  deal: 'hsl(var(--primary))',
  party: 'hsl(var(--muted-foreground))',
  recipient: 'hsl(var(--accent))',
  bank_account: 'hsl(var(--muted-foreground))',
  document: 'hsl(var(--primary))',
  waterfall_tier: 'hsl(var(--accent))',
  discrepancy: 'hsl(var(--destructive))',
  calculation: 'hsl(var(--warning))',
  source: 'hsl(var(--muted-foreground))',
  tier: 'hsl(var(--primary))',
  bank: 'hsl(var(--muted-foreground))',
  payment: 'hsl(var(--success))',
};

const objectTypeLabels: Record<string, string> = {
  deal: 'Deal',
  party: 'Party',
  recipient: 'Recipient',
  bank_account: 'Bank Account',
  bank: 'Bank Account',
  document: 'Document',
  waterfall_tier: 'Tier',
  tier: 'Tier',
  discrepancy: 'Discrepancy',
  calculation: 'Calculation',
  source: 'Source',
  payment: 'Payment',
};

const defaultEdgeOptions = {
  type: 'smoothstep',
  markerEnd: {
    type: MarkerType.ArrowClosed,
    width: 16,
    height: 16,
    color: 'hsl(var(--muted-foreground))'
  },
  style: {
    strokeWidth: 2,
    stroke: 'hsl(var(--border))'
  }
};

function LineageContent() {
  const navigate = useNavigate();
  const { dealId } = useParams<{ dealId: string }>();
  const { 
    lineageData, 
    loading, 
    loadingProgress, 
    error, 
    cancelLoading,
    refresh 
  } = useLineageData(dealId);
  
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { getNodes } = useReactFlow();
  
  const [selectedNode, setSelectedNode] = useState<LineageNode | null>(null);
  const [isImpactMode, setIsImpactMode] = useState(false);
  const [highlightedNodes, setHighlightedNodes] = useState<Set<string>>(new Set());
  const [isWhatIfOpen, setIsWhatIfOpen] = useState(false);
  const [scenarioModifications, setScenarioModifications] = useState<Map<string, { original: number; modified: number }>>(new Map());
  const [allDeals, setAllDeals] = useState<{ id: string; name: string }[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('full');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('lr');
  const [visibleTypes, setVisibleTypes] = useState<Set<string>>(
    new Set(['deal', 'party', 'recipient', 'document', 'tier', 'discrepancy', 'bank', 'calculation'])
  );

  // Fetch all available deals for the selector
  useEffect(() => {
    const fetchDeals = async () => {
      const { data, error } = await supabase
        .from('deals')
        .select('id, name')
        .order('created_at', { ascending: false });
      
      if (data && !error) {
        setAllDeals(data);
      }
    };
    fetchDeals();
  }, []);

  const handleDealChange = useCallback((newDealId: string) => {
    if (newDealId !== dealId) {
      navigate(`/lineage/${newDealId}`);
    }
  }, [dealId, navigate]);

  // Filter nodes based on view mode, search, and visible types
  const filteredData = useMemo(() => {
    if (!lineageData) return { nodes: [], edges: [] };

    let nodes = lineageData.nodes;
    let edges = lineageData.edges;

    // Filter by view mode
    if (viewMode === 'recipients') {
      const allowedTypes = ['deal', 'recipient', 'bank', 'tier'];
      nodes = nodes.filter(n => allowedTypes.includes((n.data as any).type) || allowedTypes.includes((n.data as any).objectType));
    } else if (viewMode === 'documents') {
      const allowedTypes = ['deal', 'document', 'source'];
      nodes = nodes.filter(n => allowedTypes.includes((n.data as any).type) || allowedTypes.includes((n.data as any).objectType));
    } else if (viewMode === 'discrepancies') {
      const allowedTypes = ['deal', 'discrepancy', 'recipient'];
      nodes = nodes.filter(n => allowedTypes.includes((n.data as any).type) || allowedTypes.includes((n.data as any).objectType));
    } else if (viewMode === 'tiers') {
      const allowedTypes = ['deal', 'tier', 'recipient'];
      nodes = nodes.filter(n => allowedTypes.includes((n.data as any).type) || allowedTypes.includes((n.data as any).objectType));
    }

    // Filter by visible types
    nodes = nodes.filter(n => {
      const nodeType = (n.data as any).type || (n.data as any).objectType;
      return visibleTypes.has(nodeType);
    });

    // Filter by search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      nodes = nodes.filter(n => {
        const label = (n.data as any).label?.toLowerCase() || '';
        const name = (n.data as any).recipientName?.toLowerCase() || '';
        return label.includes(query) || name.includes(query);
      });
    }

    // Filter edges to only show connections between visible nodes
    const nodeIds = new Set(nodes.map(n => n.id));
    edges = edges.filter(e => nodeIds.has(e.source) && nodeIds.has(e.target));

    return { nodes, edges };
  }, [lineageData, viewMode, visibleTypes, searchQuery]);

  // Apply layout
  const layoutedElements = useMemo(() => {
    const direction = layoutMode === 'lr' ? 'LR' : 'TB';
    return getLayoutedElements(filteredData.nodes as any[], filteredData.edges as any[], { direction });
  }, [filteredData, layoutMode]);

  const [nodes, setNodes, onNodesChange] = useNodesState(layoutedElements.nodes as any[]);
  const [edges, setEdges, onEdgesChange] = useEdgesState(layoutedElements.edges as any[]);

  // Update nodes/edges when layout changes
  useEffect(() => {
    setNodes(layoutedElements.nodes as any[]);
    setEdges(layoutedElements.edges as any[]);
  }, [layoutedElements, setNodes, setEdges]);

  // Calculate stats
  const stats = useMemo(() => {
    const verified = nodes.filter(n => (n.data as any).status === 'verified').length;
    const pending = nodes.filter(n => (n.data as any).status === 'pending').length;
    const discrepancies = nodes.filter(n => (n.data as any).status === 'discrepancy').length;
    return { totalNodes: nodes.length, verified, pending, discrepancies };
  }, [nodes]);

  // Toggle type visibility
  const toggleType = (type: string) => {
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

  // Node click handler
  const onNodeClick = useCallback((event: React.MouseEvent, node: any) => {
    setSelectedNode(node as LineageNode);
    
    if (isImpactMode) {
      const affected = findAffectedNodes(node.id, edges, 'both');
      setHighlightedNodes(affected);
      
      setNodes(nds => nds.map(n => ({
        ...n,
        style: {
          ...n.style,
          opacity: affected.has(n.id) ? 1 : 0.25,
          transition: 'opacity 0.3s ease'
        }
      })));
      
      setEdges(eds => eds.map(e => ({
        ...e,
        style: {
          ...e.style,
          opacity: affected.has(e.source) && affected.has(e.target) ? 1 : 0.15,
          stroke: affected.has(e.source) && affected.has(e.target) 
            ? 'hsl(var(--primary))' 
            : 'hsl(var(--border))'
        },
        animated: affected.has(e.source) && affected.has(e.target)
      })));
    }
  }, [isImpactMode, edges, setNodes, setEdges]);

  // Clear highlight when clicking background
  const onPaneClick = useCallback(() => {
    if (isImpactMode && highlightedNodes.size > 0) {
      setHighlightedNodes(new Set());
      setNodes(nds => nds.map(n => ({
        ...n,
        style: { ...n.style, opacity: 1 }
      })));
      setEdges(eds => eds.map(e => ({
        ...e,
        style: { ...defaultEdgeOptions.style },
        animated: false
      })));
    }
  }, [isImpactMode, highlightedNodes, setNodes, setEdges]);

  // Trace upstream
  const handleTraceUpstream = useCallback(() => {
    if (!selectedNode) return;
    const affected = findAffectedNodes(selectedNode.id, edges, 'upstream');
    setHighlightedNodes(affected);
    
    setNodes(nds => nds.map(n => ({
      ...n,
      style: { ...n.style, opacity: affected.has(n.id) ? 1 : 0.25 }
    })));
    
    setEdges(eds => eds.map(e => ({
      ...e,
      style: {
        ...e.style,
        opacity: affected.has(e.source) && affected.has(e.target) ? 1 : 0.15,
        stroke: affected.has(e.source) && affected.has(e.target) ? 'hsl(var(--primary))' : 'hsl(var(--border))'
      },
      animated: affected.has(e.source) && affected.has(e.target)
    })));
    
    toast.success(`Found ${affected.size - 1} upstream dependencies`);
  }, [selectedNode, edges, setNodes, setEdges]);

  // Trace downstream
  const handleTraceDownstream = useCallback(() => {
    if (!selectedNode) return;
    const affected = findAffectedNodes(selectedNode.id, edges, 'downstream');
    setHighlightedNodes(affected);
    
    setNodes(nds => nds.map(n => ({
      ...n,
      style: { ...n.style, opacity: affected.has(n.id) ? 1 : 0.25 }
    })));
    
    setEdges(eds => eds.map(e => ({
      ...e,
      style: {
        ...e.style,
        opacity: affected.has(e.source) && affected.has(e.target) ? 1 : 0.15,
        stroke: affected.has(e.source) && affected.has(e.target) ? 'hsl(var(--success))' : 'hsl(var(--border))'
      },
      animated: affected.has(e.source) && affected.has(e.target)
    })));
    
    toast.success(`Found ${affected.size - 1} downstream dependents`);
  }, [selectedNode, edges, setNodes, setEdges]);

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
    toast.info('Generating PNG...');
    
    try {
      const flowElement = reactFlowWrapper.current.querySelector('.react-flow') as HTMLElement;
      if (!flowElement) throw new Error('Flow element not found');
      
      const dataUrl = await toPng(flowElement, {
        backgroundColor: 'hsl(var(--background))',
        width: flowElement.offsetWidth * 2,
        height: flowElement.offsetHeight * 2,
        style: {
          transform: 'scale(2)',
          transformOrigin: 'top left',
        },
      });
      
      const filename = `lineage_${new Date().toISOString().split('T')[0]}.png`;
      downloadImage(dataUrl, filename);
      toast.success('PNG exported successfully!');
    } catch (error) {
      console.error('Export failed:', error);
      toast.error('Failed to export PNG');
    } finally {
      setIsExporting(false);
    }
  }, [downloadImage]);

  const handleExportSvg = useCallback(async () => {
    if (!reactFlowWrapper.current) return;
    
    setIsExporting(true);
    toast.info('Generating SVG...');
    
    try {
      const flowElement = reactFlowWrapper.current.querySelector('.react-flow') as HTMLElement;
      if (!flowElement) throw new Error('Flow element not found');
      
      const dataUrl = await toSvg(flowElement, {
        backgroundColor: 'hsl(var(--background))',
      });
      
      const filename = `lineage_${new Date().toISOString().split('T')[0]}.svg`;
      downloadImage(dataUrl, filename);
      toast.success('SVG exported successfully!');
    } catch (error) {
      console.error('Export failed:', error);
      toast.error('Failed to export SVG');
    } finally {
      setIsExporting(false);
    }
  }, [downloadImage]);

  // What-If Handlers
  const handlePreviewScenario = useCallback((modifications: ScenarioModification[]) => {
    const priceModification = modifications.find(m => m.field === 'purchasePrice');
    const escrowModification = modifications.find(m => m.field === 'escrowPercentage');
    
    if (!priceModification || !escrowModification) return;

    const priceRatio = priceModification.newValue / priceModification.originalValue;
    const newEscrowPercent = escrowModification.newValue / 100;
    const originalEscrowPercent = escrowModification.originalValue / 100;
    const escrowDelta = newEscrowPercent - originalEscrowPercent;

    setNodes(nds => nds.map(n => {
      const data = n.data as any;
      
      if (data.type === 'recipient' && data.amount) {
        const originalAmount = data.amount;
        let newAmount = originalAmount * priceRatio;
        newAmount = newAmount * (1 - escrowDelta);
        const delta = newAmount - originalAmount;
        
        scenarioModifications.set(n.id, { original: originalAmount, modified: newAmount });
        
        return {
          ...n,
          data: {
            ...data,
            scenarioAmount: newAmount,
            scenarioDelta: delta,
            isScenario: true
          },
          style: {
            ...n.style,
            boxShadow: delta > 0 
              ? '0 0 20px rgba(34, 197, 94, 0.4)' 
              : delta < 0 
                ? '0 0 20px rgba(239, 68, 68, 0.4)'
                : undefined
          }
        };
      }
      
      return n;
    }));

    toast.success('Scenario preview active');
  }, [setNodes, scenarioModifications]);

  const handleResetScenario = useCallback(() => {
    scenarioModifications.clear();
    
    setNodes(nds => nds.map(n => {
      const data = n.data as any;
      
      if (data.isScenario) {
        const { scenarioAmount, scenarioDelta, isScenario, ...cleanData } = data;
        return {
          ...n,
          data: cleanData,
          style: {
            ...n.style,
            boxShadow: undefined
          }
        };
      }
      
      return n;
    }));

    toast.success('Scenario reset');
  }, [setNodes, scenarioModifications]);

  const handleApplyScenario = useCallback((modifications: ScenarioModification[]) => {
    toast.success('Scenario applied');
    handleResetScenario();
    setIsWhatIfOpen(false);
  }, [handleResetScenario]);

  const handleCancelLoading = useCallback(() => {
    cancelLoading();
    navigate('/deals');
  }, [cancelLoading, navigate]);

  // Loading state
  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <div className="text-center space-y-6 max-w-sm w-full px-6">
          <div className="relative">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg">
              <GitBranch className="h-8 w-8 text-primary-foreground animate-pulse" />
            </div>
            <button
              onClick={handleCancelLoading}
              className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-muted hover:bg-muted/80 flex items-center justify-center transition-colors"
            >
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>
          
          <div className="space-y-2">
            <p className="text-foreground font-medium">Loading deal graph...</p>
            <p className="text-sm text-muted-foreground">{loadingProgress}% complete</p>
          </div>
          
          <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-primary to-primary/70 rounded-full transition-all duration-300"
              style={{ width: `${loadingProgress}%` }}
            />
          </div>
          
          <Button variant="outline" size="sm" onClick={handleCancelLoading} className="gap-2">
            <X className="h-4 w-4" />
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <div className="text-center space-y-4 max-w-md">
          <div className="w-12 h-12 mx-auto rounded-xl bg-destructive/10 flex items-center justify-center">
            <GitBranch className="h-6 w-6 text-destructive" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">Unable to Load Graph</h2>
          <p className="text-muted-foreground">{error}</p>
          <div className="flex gap-2 justify-center">
            <Button variant="outline" onClick={() => navigate('/deals')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Deals
            </Button>
            <Button onClick={refresh}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={reactFlowWrapper} className="h-full flex flex-col bg-background">
      {/* Toolbar */}
      <div className="h-12 border-b border-border/40 bg-background/80 backdrop-blur-sm flex items-center gap-3 px-4">
        {/* Search */}
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search nodes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-8 bg-background border-border text-sm"
          />
        </div>

        <div className="h-6 w-px bg-border/40" />

        {/* View Mode */}
        <Select value={viewMode} onValueChange={(v) => setViewMode(v as ViewMode)}>
          <SelectTrigger className="w-40 h-8 text-sm bg-background border-border">
            <SelectValue placeholder="View" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="full">Full Graph</SelectItem>
            <SelectItem value="recipients">Recipients</SelectItem>
            <SelectItem value="documents">Documents</SelectItem>
            <SelectItem value="discrepancies">Discrepancies</SelectItem>
            <SelectItem value="tiers">Waterfall Tiers</SelectItem>
          </SelectContent>
        </Select>

        {/* Layout Mode */}
        <Select value={layoutMode} onValueChange={(v) => setLayoutMode(v as LayoutMode)}>
          <SelectTrigger className="w-36 h-8 text-sm bg-background border-border">
            <SelectValue placeholder="Layout" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="lr">Left to Right</SelectItem>
            <SelectItem value="hierarchical">Hierarchical</SelectItem>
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
            {Object.entries(objectTypeLabels).map(([type, label]) => (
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
                  {label}
                </div>
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="h-6 w-px bg-border/40" />

        {/* Impact Mode */}
        <Button
          variant={isImpactMode ? "default" : "outline"}
          size="sm"
          className="h-8 gap-2"
          onClick={() => setIsImpactMode(!isImpactMode)}
        >
          <Zap className={cn("h-3.5 w-3.5", isImpactMode && "text-warning")} />
          Impact Mode
        </Button>

        {/* What-If Button */}
        <Button 
          variant={isWhatIfOpen ? "default" : "outline"} 
          size="sm"
          onClick={() => setIsWhatIfOpen(!isWhatIfOpen)}
          className="h-8 gap-2"
        >
          <FlaskConical className="h-3.5 w-3.5" />
          What-If
        </Button>

        {/* Export */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" disabled={isExporting} className="h-8 gap-2">
              {isExporting ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              Export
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

        {/* Stats */}
        <div className="ml-auto flex items-center gap-4 text-xs text-muted-foreground">
          <span>{stats.totalNodes} nodes</span>
          <span className="text-success">{stats.verified} verified</span>
          <span className="text-warning">{stats.pending} pending</span>
          {stats.discrepancies > 0 && (
            <span className="text-destructive">{stats.discrepancies} discrepancies</span>
          )}
        </div>
      </div>

      {/* Main Canvas */}
      <div className="flex-1 relative bg-muted/20">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={onNodeClick}
          onPaneClick={onPaneClick}
          nodeTypes={nodeTypes}
          defaultEdgeOptions={defaultEdgeOptions}
          connectionMode={ConnectionMode.Loose}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.1}
          maxZoom={2}
          proOptions={{ hideAttribution: true }}
        >
          <Background 
            variant={BackgroundVariant.Dots} 
            gap={24} 
            size={1} 
            color="hsl(var(--border))" 
          />
          <Controls className="!bg-background/90 !backdrop-blur-sm !border-border/50 !shadow-lg !rounded-xl" />
          <MiniMap 
            className="!bg-background/90 !backdrop-blur-sm !border-border/50 !rounded-xl"
            nodeColor={(node) => {
              const status = (node.data as any).status as VerificationStatus;
              if (status === 'verified') return 'hsl(var(--success))';
              if (status === 'discrepancy') return 'hsl(var(--destructive))';
              if (status === 'pending') return 'hsl(var(--warning))';
              return 'hsl(var(--muted-foreground))';
            }}
            maskColor="hsl(var(--background) / 0.8)"
          />
        </ReactFlow>

        {/* Legend */}
        <div className="absolute bottom-4 left-4 z-10">
          <div className="bg-background/90 backdrop-blur-sm rounded-xl border border-border/50 shadow-lg p-3">
            <p className="text-xs font-medium text-muted-foreground mb-2">Object Types</p>
            <div className="flex flex-wrap gap-2">
              {Array.from(visibleTypes).map(type => (
                <div key={type} className="flex items-center gap-1.5">
                  <div 
                    className="w-2.5 h-2.5 rounded-full" 
                    style={{ backgroundColor: objectTypeColors[type] }}
                  />
                  <span className="text-xs text-foreground">{objectTypeLabels[type]}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* What-If Panel */}
        <WhatIfPanel
          isOpen={isWhatIfOpen}
          onClose={() => setIsWhatIfOpen(false)}
          dealData={lineageData || { dealName: '', nodes: [], edges: [], purchasePrice: 0, escrowPercentage: 0, escrowAmount: 0, totalRecipients: 0 }}
          onApplyScenario={handleApplyScenario}
          onPreviewScenario={handlePreviewScenario}
          onResetScenario={handleResetScenario}
        />

        {/* Detail Panel */}
        {selectedNode && (
          <DetailPanel
            node={selectedNode}
            onClose={() => {
              setSelectedNode(null);
              onPaneClick();
            }}
            onTraceUpstream={handleTraceUpstream}
            onTraceDownstream={handleTraceDownstream}
          />
        )}
      </div>
    </div>
  );
}

export const LineageVisualization = () => {
  return (
    <ReactFlowProvider>
      <LineageContent />
    </ReactFlowProvider>
  );
};
