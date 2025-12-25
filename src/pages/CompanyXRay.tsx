/**
 * Company X-Ray Page
 * 
 * Visual portfolio company analysis - see inside companies with nested blocks.
 * Like Russian nesting dolls - tap to go deeper, pinch to zoom out.
 * 
 * The power: See a $2B fund broken into 8 companies, each broken into regions,
 * each broken into products, each broken into customer segments - all with
 * performance metrics at every level.
 * 
 * The simplicity: Just tap and look. No training needed.
 */

import React, { useState, useMemo, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, 
  Search, 
  Download, 
  Settings, 
  ChevronRight,
  Globe,
  Package,
  Users,
  Building2,
  LayoutGrid,
  List,
  ZoomIn,
  ZoomOut,
  Maximize2,
} from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

// Import X-Ray components
import { 
  EntityBlock, 
  EntityBlockGrid,
  EntityBlockTree,
  HealthIndicator,
  MetricDisplay,
  KPIStrip,
  type EntityBlockProps,
} from '@/components/xray';

// Import design system
import { 
  formatCurrency, 
  formatGrowth, 
  formatPercent,
  colors,
} from '@/styles/design-system';

// ============================================================================
// TYPES
// ============================================================================

type ViewType = 'geography' | 'product' | 'customer' | 'pnl' | 'organization';

interface PortfolioEntity extends EntityBlockProps {
  children?: PortfolioEntity[];
}

// ============================================================================
// MOCK DATA
// ============================================================================

const mockFundData: PortfolioEntity = {
  id: 'fund-1',
  name: 'Summit Partners Fund IV',
  entityType: 'fund',
  level: 0,
  metrics: {
    revenue: 2_100_000_000,
    revenueGrowthYoY: 0.18,
    ebitda: 420_000_000,
    ebitdaMargin: 0.20,
  },
  healthScore: 82,
  peScore: 78,
  currency: 'USD',
  reportingPeriod: 'Q3 2024',
  children: [
    {
      id: 'company-1',
      name: 'Acme Corp',
      entityType: 'company',
      level: 1,
      metrics: {
        revenue: 450_000_000,
        revenueGrowthYoY: 0.22,
        ebitda: 67_500_000,
        ebitdaMargin: 0.15,
      },
      healthScore: 85,
      peScore: 82,
      currency: 'USD',
      reportingPeriod: 'Q3 2024',
      children: [
        {
          id: 'geo-1',
          name: 'North America',
          entityType: 'geography',
          level: 2,
          metrics: {
            revenue: 280_000_000,
            revenueGrowthYoY: 0.18,
            ebitda: 44_800_000,
            ebitdaMargin: 0.16,
          },
          healthScore: 88,
          currency: 'USD',
          children: [
            {
              id: 'product-1',
              name: 'SaaS Platform',
              entityType: 'product',
              level: 3,
              metrics: {
                revenue: 200_000_000,
                revenueGrowthYoY: 0.25,
                ebitdaMargin: 0.22,
              },
              healthScore: 92,
              currency: 'USD',
              children: [
                {
                  id: 'segment-1',
                  name: 'Enterprise',
                  entityType: 'customer_segment',
                  level: 4,
                  metrics: {
                    revenue: 140_000_000,
                    revenueGrowthYoY: 0.20,
                    ebitdaMargin: 0.25,
                  },
                  healthScore: 90,
                  currency: 'USD',
                },
                {
                  id: 'segment-2',
                  name: 'SMB',
                  entityType: 'customer_segment',
                  level: 4,
                  metrics: {
                    revenue: 60_000_000,
                    revenueGrowthYoY: 0.35,
                    ebitdaMargin: 0.18,
                  },
                  healthScore: 85,
                  currency: 'USD',
                },
              ],
            },
            {
              id: 'product-2',
              name: 'Direct Mail',
              entityType: 'product',
              level: 3,
              metrics: {
                revenue: 80_000_000,
                revenueGrowthYoY: 0.05,
                ebitdaMargin: 0.08,
              },
              healthScore: 55,
              currency: 'USD',
            },
          ],
        },
        {
          id: 'geo-2',
          name: 'Europe',
          entityType: 'geography',
          level: 2,
          metrics: {
            revenue: 120_000_000,
            revenueGrowthYoY: 0.28,
            ebitdaMargin: 0.14,
          },
          healthScore: 78,
          currency: 'USD',
        },
        {
          id: 'geo-3',
          name: 'Asia Pacific',
          entityType: 'geography',
          level: 2,
          metrics: {
            revenue: 50_000_000,
            revenueGrowthYoY: 0.45,
            ebitdaMargin: 0.10,
          },
          healthScore: 72,
          currency: 'USD',
        },
      ],
    },
    {
      id: 'company-2',
      name: 'TechFlow',
      entityType: 'company',
      level: 1,
      metrics: {
        revenue: 280_000_000,
        revenueGrowthYoY: 0.15,
        ebitdaMargin: 0.18,
      },
      healthScore: 80,
      currency: 'USD',
    },
    {
      id: 'company-3',
      name: 'DataWise',
      entityType: 'company',
      level: 1,
      metrics: {
        revenue: 180_000_000,
        revenueGrowthYoY: 0.04,
        ebitdaMargin: 0.08,
      },
      healthScore: 45,
      currency: 'USD',
    },
    {
      id: 'company-4',
      name: 'CloudMax',
      entityType: 'company',
      level: 1,
      metrics: {
        revenue: 95_000_000,
        revenueGrowthYoY: 0.31,
        ebitdaMargin: 0.22,
      },
      healthScore: 88,
      currency: 'USD',
    },
  ],
};

// ============================================================================
// VIEW TYPE CONFIG
// ============================================================================

const viewTypeConfig: Record<ViewType, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  geography: { label: 'Geography', icon: Globe },
  product: { label: 'Product', icon: Package },
  customer: { label: 'Customer', icon: Users },
  pnl: { label: 'P&L', icon: Building2 },
  organization: { label: 'Org', icon: Users },
};

// ============================================================================
// BREADCRUMB COMPONENT
// ============================================================================

interface BreadcrumbItem {
  id: string;
  name: string;
  level: number;
}

function Breadcrumb({ 
  items, 
  onNavigate 
}: { 
  items: BreadcrumbItem[]; 
  onNavigate: (id: string) => void;
}) {
  return (
    <div className="flex items-center gap-2 text-sm">
      {items.map((item, index) => (
        <React.Fragment key={item.id}>
          {index > 0 && <ChevronRight className="w-4 h-4 text-gray-400" />}
          <button
            onClick={() => onNavigate(item.id)}
            className={cn(
              'hover:text-blue-600 transition-colors',
              index === items.length - 1 
                ? 'text-gray-900 font-medium' 
                : 'text-gray-500'
            )}
          >
            {item.name}
          </button>
        </React.Fragment>
      ))}
    </div>
  );
}

// ============================================================================
// DETAIL PANEL COMPONENT
// ============================================================================

function DetailPanel({ 
  entity, 
  onClose 
}: { 
  entity: PortfolioEntity | null; 
  onClose: () => void;
}) {
  if (!entity) return null;
  
  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="fixed right-0 top-0 bottom-0 w-[400px] bg-white border-l border-gray-200 shadow-xl z-50"
    >
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">{entity.name}</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            ✕
          </Button>
        </div>
        
        <HealthIndicator score={entity.healthScore} variant="bar" size="lg" />
      </div>
      
      <ScrollArea className="h-[calc(100vh-200px)]">
        <div className="p-6 space-y-6">
          {/* Key Metrics */}
          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
              Key Metrics
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <MetricDisplay
                value={entity.metrics.revenue}
                label="Revenue"
                format="currency"
                size="md"
              />
              <MetricDisplay
                value={entity.metrics.revenueGrowthYoY}
                label="Growth YoY"
                format="growth"
                size="md"
              />
              {entity.metrics.ebitdaMargin && (
                <MetricDisplay
                  value={entity.metrics.ebitdaMargin}
                  label="EBITDA Margin"
                  format="percent"
                  size="md"
                />
              )}
              {entity.peScore && (
                <MetricDisplay
                  value={entity.peScore}
                  label="PE Score"
                  format="raw"
                  size="md"
                />
              )}
            </div>
          </div>
          
          {/* Children Summary */}
          {entity.children && entity.children.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
                Breakdown ({entity.children.length})
              </h3>
              <div className="space-y-2">
                {entity.children.map((child) => (
                  <div 
                    key={child.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div>
                      <div className="font-medium text-gray-900">{child.name}</div>
                      <div className="text-sm text-gray-500">
                        {formatCurrency(child.metrics.revenue)}
                      </div>
                    </div>
                    <HealthIndicator score={child.healthScore} variant="dots" size="sm" showScore={false} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
    </motion.div>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function CompanyXRay() {
  const navigate = useNavigate();
  const { fundId } = useParams();
  
  // State
  const [viewType, setViewType] = useState<ViewType>('geography');
  const [displayMode, setDisplayMode] = useState<'grid' | 'tree'>('grid');
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<string[]>(['fund-1', 'company-1']);
  const [searchQuery, setSearchQuery] = useState('');
  const [zoomLevel, setZoomLevel] = useState(1);
  const [focusedEntity, setFocusedEntity] = useState<PortfolioEntity>(mockFundData);
  
  // Breadcrumb path
  const [breadcrumbPath, setBreadcrumbPath] = useState<BreadcrumbItem[]>([
    { id: 'fund-1', name: 'Summit Partners Fund IV', level: 0 },
  ]);
  
  // Find entity by ID
  const findEntity = useCallback((id: string, entity: PortfolioEntity = mockFundData): PortfolioEntity | null => {
    if (entity.id === id) return entity;
    if (entity.children) {
      for (const child of entity.children) {
        const found = findEntity(id, child);
        if (found) return found;
      }
    }
    return null;
  }, []);
  
  // Selected entity
  const selectedEntity = useMemo(() => {
    if (!selectedEntityId) return null;
    return findEntity(selectedEntityId);
  }, [selectedEntityId, findEntity]);
  
  // Handle entity click
  const handleEntityClick = useCallback((id: string) => {
    const entity = findEntity(id);
    if (entity) {
      setSelectedEntityId(id);
    }
  }, [findEntity]);
  
  // Handle entity expand (drill down)
  const handleEntityExpand = useCallback((id: string) => {
    const entity = findEntity(id);
    if (entity && entity.children && entity.children.length > 0) {
      setFocusedEntity(entity);
      setBreadcrumbPath(prev => [...prev, { id: entity.id, name: entity.name, level: entity.level }]);
      setExpandedIds(prev => 
        prev.includes(id) 
          ? prev.filter(i => i !== id)
          : [...prev, id]
      );
    }
  }, [findEntity]);
  
  // Handle breadcrumb navigation
  const handleBreadcrumbNavigate = useCallback((id: string) => {
    const entity = findEntity(id);
    if (entity) {
      setFocusedEntity(entity);
      const index = breadcrumbPath.findIndex(b => b.id === id);
      if (index >= 0) {
        setBreadcrumbPath(breadcrumbPath.slice(0, index + 1));
      }
    }
  }, [findEntity, breadcrumbPath]);
  
  // Toggle expand
  const handleToggleExpand = useCallback((id: string) => {
    setExpandedIds(prev => 
      prev.includes(id) 
        ? prev.filter(i => i !== id)
        : [...prev, id]
    );
  }, []);
  
  // Zoom controls
  const handleZoomIn = () => setZoomLevel(prev => Math.min(prev + 0.1, 1.5));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(prev - 0.1, 0.5));
  const handleZoomReset = () => setZoomLevel(1);
  
  // Get entities to display
  const displayEntities = useMemo(() => {
    if (focusedEntity.children) {
      return focusedEntity.children;
    }
    return [focusedEntity];
  }, [focusedEntity]);
  
  return (
    <AppLayout>
      <div className="min-h-screen bg-gray-100">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-gray-200">
          <div className="px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">Company X-Ray</h1>
                <p className="text-sm text-gray-500">Portfolio analysis</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 w-[200px]"
                />
              </div>
              
              <Button variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
              <Button variant="ghost" size="sm">
                <Settings className="w-4 h-4" />
              </Button>
            </div>
          </div>
          
          {/* Breadcrumb + View Toggles */}
          <div className="px-6 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
            <Breadcrumb items={breadcrumbPath} onNavigate={handleBreadcrumbNavigate} />
            
            <div className="flex items-center gap-4">
              {/* View Type Tabs */}
              <Tabs value={viewType} onValueChange={(v) => setViewType(v as ViewType)}>
                <TabsList className="h-8">
                  {Object.entries(viewTypeConfig).map(([key, config]) => {
                    const Icon = config.icon;
                    return (
                      <TabsTrigger key={key} value={key} className="text-xs px-3 h-7">
                        <Icon className="w-3 h-3 mr-1" />
                        {config.label}
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
              </Tabs>
              
              {/* Display Mode Toggle */}
              <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
                <button
                  onClick={() => setDisplayMode('grid')}
                  className={cn(
                    'p-1.5 transition-colors',
                    displayMode === 'grid' ? 'bg-gray-100 text-gray-900' : 'text-gray-400 hover:text-gray-600'
                  )}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDisplayMode('tree')}
                  className={cn(
                    'p-1.5 transition-colors',
                    displayMode === 'tree' ? 'bg-gray-100 text-gray-900' : 'text-gray-400 hover:text-gray-600'
                  )}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
        
        {/* KPI Strip */}
        <KPIStrip
          metrics={[
            { value: focusedEntity.metrics.revenue, label: 'Revenue', format: 'currency', trend: focusedEntity.metrics.revenueGrowthYoY },
            { value: focusedEntity.metrics.revenueGrowthYoY, label: 'Growth YoY', format: 'growth' },
            { value: focusedEntity.metrics.ebitdaMargin || 0, label: 'EBITDA Margin', format: 'percent' },
            { value: focusedEntity.healthScore, label: 'Health Score', format: 'raw' },
          ]}
        />
        
        {/* Main Canvas */}
        <div 
          className="p-6"
          style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'top left' }}
        >
          {displayMode === 'grid' ? (
            <EntityBlockGrid
              entities={displayEntities.map(e => ({
                ...e,
                childCount: e.children?.length || 0,
              }))}
              onEntityClick={handleEntityClick}
              onEntityExpand={handleEntityExpand}
              selectedId={selectedEntityId || undefined}
              expandedIds={expandedIds}
            />
          ) : (
            <div className="space-y-4">
              {displayEntities.map((entity) => (
                <EntityBlockTree
                  key={entity.id}
                  root={{
                    ...entity,
                    childCount: entity.children?.length || 0,
                  }}
                  onEntityClick={handleEntityClick}
                  selectedId={selectedEntityId || undefined}
                  expandedIds={expandedIds}
                  onToggleExpand={handleToggleExpand}
                />
              ))}
            </div>
          )}
        </div>
        
        {/* Zoom Controls */}
        <div className="fixed bottom-6 right-6 flex items-center gap-2 bg-white border border-gray-200 rounded-lg p-1 shadow-lg">
          <button
            onClick={handleZoomOut}
            className="p-2 hover:bg-gray-100 rounded transition-colors"
          >
            <ZoomOut className="w-4 h-4 text-gray-600" />
          </button>
          <span className="text-sm text-gray-600 w-12 text-center">
            {Math.round(zoomLevel * 100)}%
          </span>
          <button
            onClick={handleZoomIn}
            className="p-2 hover:bg-gray-100 rounded transition-colors"
          >
            <ZoomIn className="w-4 h-4 text-gray-600" />
          </button>
          <div className="w-px h-6 bg-gray-200" />
          <button
            onClick={handleZoomReset}
            className="p-2 hover:bg-gray-100 rounded transition-colors"
          >
            <Maximize2 className="w-4 h-4 text-gray-600" />
          </button>
        </div>
        
        {/* Detail Panel */}
        <AnimatePresence>
          {selectedEntity && (
            <DetailPanel 
              entity={selectedEntity} 
              onClose={() => setSelectedEntityId(null)} 
            />
          )}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}
