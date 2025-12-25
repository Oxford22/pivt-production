/**
 * Insights Builder Page
 * 
 * Build custom analyses without code.
 * 
 * Three-step workflow:
 * 1. Select entities (companies, segments, metrics)
 * 2. Choose analysis type (comparison, trend, benchmark)
 * 3. Get instant insight with one-click export
 * 
 * The power: Any analysis an associate could do in Excel, done in 30 seconds.
 * The simplicity: Three steps. No formulas. No pivot tables.
 */

import React, { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  Play,
  RefreshCw,
  Save,
  Share2,
  Sparkles,
  TrendingUp,
  BarChart3,
  GitCompare,
  Target,
  Calendar,
  Building2,
  Globe,
  Package,
  Users,
  DollarSign,
  Percent,
  Hash,
  Plus,
  X,
  ChevronDown,
} from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import {
  formatCurrency,
  formatGrowth,
  formatPercent,
  colors,
} from '@/styles/design-system';
import { MetricDisplay, MetricGrid } from '@/components/xray';
import {
  generateAnalysis,
  type AnalysisResult,
  type EntityData,
  type MetricType as InsightMetricType,
  type Insight,
  type InsightPriority,
  type InsightCategory,
  metricConfig,
} from '@/lib/insights';

// ============================================================================
// TYPES
// ============================================================================

type Step = 'entities' | 'analysis' | 'results';

type EntityType = 'company' | 'geography' | 'product' | 'segment';
type AnalysisType = 'comparison' | 'trend' | 'benchmark' | 'waterfall' | 'cohort';
type MetricType = 'revenue' | 'growth' | 'margin' | 'headcount' | 'arpu' | 'churn' | 'ltv' | 'cac';
type TimePeriod = 'qtd' | 'ytd' | 'ttm' | 'custom';

interface SelectedEntity {
  id: string;
  name: string;
  type: EntityType;
}

interface SelectedMetric {
  id: MetricType;
  name: string;
}

interface InsightResult {
  title: string;
  summary: string;
  metrics: Array<{
    entity: string;
    value: number;
    change?: number;
    format: 'currency' | 'percent' | 'growth' | 'raw';
  }>;
  insights: string[];
  chartData?: any;
}

// ============================================================================
// MOCK DATA
// ============================================================================

const availableEntities: Record<EntityType, SelectedEntity[]> = {
  company: [
    { id: 'c1', name: 'Acme Corp', type: 'company' },
    { id: 'c2', name: 'TechFlow', type: 'company' },
    { id: 'c3', name: 'DataWise', type: 'company' },
    { id: 'c4', name: 'CloudMax', type: 'company' },
    { id: 'c5', name: 'NetScale', type: 'company' },
  ],
  geography: [
    { id: 'g1', name: 'North America', type: 'geography' },
    { id: 'g2', name: 'Europe', type: 'geography' },
    { id: 'g3', name: 'Asia Pacific', type: 'geography' },
    { id: 'g4', name: 'Latin America', type: 'geography' },
  ],
  product: [
    { id: 'p1', name: 'SaaS Platform', type: 'product' },
    { id: 'p2', name: 'Professional Services', type: 'product' },
    { id: 'p3', name: 'Data Analytics', type: 'product' },
    { id: 'p4', name: 'Enterprise Suite', type: 'product' },
  ],
  segment: [
    { id: 's1', name: 'Enterprise', type: 'segment' },
    { id: 's2', name: 'Mid-Market', type: 'segment' },
    { id: 's3', name: 'SMB', type: 'segment' },
    { id: 's4', name: 'Consumer', type: 'segment' },
  ],
};

const availableMetrics: SelectedMetric[] = [
  { id: 'revenue', name: 'Revenue' },
  { id: 'growth', name: 'Growth Rate' },
  { id: 'margin', name: 'EBITDA Margin' },
  { id: 'headcount', name: 'Headcount' },
  { id: 'arpu', name: 'ARPU' },
  { id: 'churn', name: 'Churn Rate' },
  { id: 'ltv', name: 'LTV' },
  { id: 'cac', name: 'CAC' },
];

const analysisTypes: Array<{
  id: AnalysisType;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'comparison',
    name: 'Side-by-Side Comparison',
    description: 'Compare metrics across selected entities',
    icon: GitCompare,
  },
  {
    id: 'trend',
    name: 'Trend Analysis',
    description: 'Track metrics over time',
    icon: TrendingUp,
  },
  {
    id: 'benchmark',
    name: 'Benchmark Analysis',
    description: 'Compare against industry benchmarks',
    icon: Target,
  },
  {
    id: 'waterfall',
    name: 'Waterfall Analysis',
    description: 'Break down changes by driver',
    icon: BarChart3,
  },
  {
    id: 'cohort',
    name: 'Cohort Analysis',
    description: 'Analyze by time-based cohorts',
    icon: Calendar,
  },
];

// ============================================================================
// STEP INDICATOR
// ============================================================================

function StepIndicator({ 
  currentStep, 
  steps 
}: { 
  currentStep: Step; 
  steps: Array<{ id: Step; label: string }>;
}) {
  const currentIndex = steps.findIndex(s => s.id === currentStep);
  
  return (
    <div className="flex items-center justify-center gap-4">
      {steps.map((step, index) => {
        const isActive = step.id === currentStep;
        const isCompleted = index < currentIndex;
        
        return (
          <React.Fragment key={step.id}>
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors',
                  isActive && 'bg-blue-600 text-white',
                  isCompleted && 'bg-emerald-500 text-white',
                  !isActive && !isCompleted && 'bg-gray-200 text-gray-500'
                )}
              >
                {isCompleted ? <Check className="w-4 h-4" /> : index + 1}
              </div>
              <span
                className={cn(
                  'text-sm font-medium',
                  isActive && 'text-gray-900',
                  !isActive && 'text-gray-500'
                )}
              >
                {step.label}
              </span>
            </div>
            
            {index < steps.length - 1 && (
              <div
                className={cn(
                  'w-12 h-0.5',
                  index < currentIndex ? 'bg-emerald-500' : 'bg-gray-200'
                )}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ============================================================================
// ENTITY SELECTOR
// ============================================================================

function EntitySelector({
  selectedEntities,
  onToggle,
}: {
  selectedEntities: SelectedEntity[];
  onToggle: (entity: SelectedEntity) => void;
}) {
  const [activeTab, setActiveTab] = useState<EntityType>('company');
  
  const entityTypeConfig: Record<EntityType, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
    company: { label: 'Companies', icon: Building2 },
    geography: { label: 'Geographies', icon: Globe },
    product: { label: 'Products', icon: Package },
    segment: { label: 'Segments', icon: Users },
  };
  
  const isSelected = (entity: SelectedEntity) => 
    selectedEntities.some(e => e.id === entity.id);
  
  return (
    <div className="space-y-4">
      {/* Entity Type Tabs */}
      <div className="flex gap-2 border-b border-gray-200 pb-2">
        {Object.entries(entityTypeConfig).map(([type, config]) => {
          const Icon = config.icon;
          return (
            <button
              key={type}
              onClick={() => setActiveTab(type as EntityType)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                activeTab === type
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-gray-500 hover:bg-gray-50'
              )}
            >
              <Icon className="w-4 h-4" />
              {config.label}
            </button>
          );
        })}
      </div>
      
      {/* Entity List */}
      <div className="grid grid-cols-2 gap-2">
        {availableEntities[activeTab].map((entity) => (
          <button
            key={entity.id}
            onClick={() => onToggle(entity)}
            className={cn(
              'flex items-center justify-between p-3 rounded-lg border text-left transition-all',
              isSelected(entity)
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300 bg-white'
            )}
          >
            <span className="font-medium text-gray-900">{entity.name}</span>
            {isSelected(entity) && (
              <Check className="w-4 h-4 text-blue-600" />
            )}
          </button>
        ))}
      </div>
      
      {/* Selected Entities */}
      {selectedEntities.length > 0 && (
        <div className="pt-4 border-t border-gray-200">
          <div className="text-sm font-medium text-gray-500 mb-2">
            Selected ({selectedEntities.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {selectedEntities.map((entity) => (
              <div
                key={entity.id}
                className="flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
              >
                {entity.name}
                <button onClick={() => onToggle(entity)}>
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// METRIC SELECTOR
// ============================================================================

function MetricSelector({
  selectedMetrics,
  onToggle,
}: {
  selectedMetrics: SelectedMetric[];
  onToggle: (metric: SelectedMetric) => void;
}) {
  const isSelected = (metric: SelectedMetric) =>
    selectedMetrics.some(m => m.id === metric.id);
  
  const metricIcons: Record<MetricType, React.ComponentType<{ className?: string }>> = {
    revenue: DollarSign,
    growth: TrendingUp,
    margin: Percent,
    headcount: Users,
    arpu: DollarSign,
    churn: Percent,
    ltv: DollarSign,
    cac: DollarSign,
  };
  
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {availableMetrics.map((metric) => {
          const Icon = metricIcons[metric.id];
          return (
            <button
              key={metric.id}
              onClick={() => onToggle(metric)}
              className={cn(
                'flex items-center gap-3 p-3 rounded-lg border text-left transition-all',
                isSelected(metric)
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300 bg-white'
              )}
            >
              <Icon className={cn(
                'w-5 h-5',
                isSelected(metric) ? 'text-blue-600' : 'text-gray-400'
              )} />
              <span className="font-medium text-gray-900">{metric.name}</span>
              {isSelected(metric) && (
                <Check className="w-4 h-4 text-blue-600 ml-auto" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// ANALYSIS TYPE SELECTOR
// ============================================================================

function AnalysisTypeSelector({
  selectedType,
  onSelect,
}: {
  selectedType: AnalysisType | null;
  onSelect: (type: AnalysisType) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3">
      {analysisTypes.map((analysis) => {
        const Icon = analysis.icon;
        const isSelected = selectedType === analysis.id;
        
        return (
          <button
            key={analysis.id}
            onClick={() => onSelect(analysis.id)}
            className={cn(
              'flex items-start gap-4 p-4 rounded-xl border text-left transition-all',
              isSelected
                ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                : 'border-gray-200 hover:border-gray-300 bg-white'
            )}
          >
            <div
              className={cn(
                'w-10 h-10 rounded-lg flex items-center justify-center',
                isSelected ? 'bg-blue-600' : 'bg-gray-100'
              )}
            >
              <Icon className={cn('w-5 h-5', isSelected ? 'text-white' : 'text-gray-600')} />
            </div>
            <div className="flex-1">
              <div className="font-semibold text-gray-900">{analysis.name}</div>
              <div className="text-sm text-gray-500">{analysis.description}</div>
            </div>
            {isSelected && (
              <Check className="w-5 h-5 text-blue-600" />
            )}
          </button>
        );
      })}
    </div>
  );
}

// ============================================================================
// RESULTS VIEW
// ============================================================================

function ResultsView({
  result,
  onExport,
  onShare,
  onSave,
}: {
  result: InsightResult;
  onExport: () => void;
  onShare: () => void;
  onSave: () => void;
}) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900">{result.title}</h2>
          <p className="text-gray-500 mt-1">{result.summary}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onSave}>
            <Save className="w-4 h-4 mr-2" />
            Save
          </Button>
          <Button variant="outline" size="sm" onClick={onShare}>
            <Share2 className="w-4 h-4 mr-2" />
            Share
          </Button>
          <Button size="sm" onClick={onExport}>
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>
      
      {/* Metrics Grid */}
      <div className="grid grid-cols-4 gap-4">
        {result.metrics.map((metric, index) => (
          <div
            key={index}
            className="bg-white border border-gray-200 rounded-xl p-4"
          >
            <div className="text-sm text-gray-500 mb-1">{metric.entity}</div>
            <div className="text-2xl font-mono font-medium text-gray-900">
              {metric.format === 'currency' && formatCurrency(metric.value)}
              {metric.format === 'percent' && formatPercent(metric.value)}
              {metric.format === 'growth' && formatGrowth(metric.value)}
              {metric.format === 'raw' && metric.value.toLocaleString()}
            </div>
            {metric.change !== undefined && (
              <div
                className={cn(
                  'text-sm font-medium mt-1',
                  metric.change > 0 ? 'text-emerald-600' : metric.change < 0 ? 'text-red-600' : 'text-gray-500'
                )}
              >
                {formatGrowth(metric.change)} vs prior
              </div>
            )}
          </div>
        ))}
      </div>
      
      {/* AI Insights */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-5 h-5 text-blue-600" />
          <h3 className="font-semibold text-gray-900">AI Insights</h3>
        </div>
        <ul className="space-y-3">
          {result.insights.map((insight, index) => (
            <li key={index} className="flex items-start gap-3">
              <div className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-2" />
              <span className="text-gray-700">{insight}</span>
            </li>
          ))}
        </ul>
      </div>
      
      {/* Placeholder for Chart */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 h-[300px] flex items-center justify-center">
        <div className="text-center text-gray-400">
          <BarChart3 className="w-12 h-12 mx-auto mb-2" />
          <div>Chart visualization would render here</div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function InsightsBuilder() {
  const navigate = useNavigate();
  
  // State
  const [currentStep, setCurrentStep] = useState<Step>('entities');
  const [selectedEntities, setSelectedEntities] = useState<SelectedEntity[]>([]);
  const [selectedMetrics, setSelectedMetrics] = useState<SelectedMetric[]>([]);
  const [selectedAnalysisType, setSelectedAnalysisType] = useState<AnalysisType | null>(null);
  const [timePeriod, setTimePeriod] = useState<TimePeriod>('ytd');
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<InsightResult | null>(null);
  
  const steps: Array<{ id: Step; label: string }> = [
    { id: 'entities', label: 'Select Data' },
    { id: 'analysis', label: 'Choose Analysis' },
    { id: 'results', label: 'View Results' },
  ];
  
  // Toggle entity selection
  const toggleEntity = useCallback((entity: SelectedEntity) => {
    setSelectedEntities(prev =>
      prev.some(e => e.id === entity.id)
        ? prev.filter(e => e.id !== entity.id)
        : [...prev, entity]
    );
  }, []);
  
  // Toggle metric selection
  const toggleMetric = useCallback((metric: SelectedMetric) => {
    setSelectedMetrics(prev =>
      prev.some(m => m.id === metric.id)
        ? prev.filter(m => m.id !== metric.id)
        : [...prev, metric]
    );
  }, []);
  
  // Generate mock entity data for the insight engine
  const generateMockEntityData = useCallback((entities: SelectedEntity[], metrics: SelectedMetric[]): EntityData[] => {
    return entities.map((entity, index) => {
      const baseMultiplier = 1 + index * 0.15; // Vary by entity
      const metricsData: Record<InsightMetricType, any> = {} as any;
      
      metrics.forEach(metric => {
        const metricId = metric.id as InsightMetricType;
        const config = metricConfig[metricId];
        
        // Generate realistic mock data based on metric type
        let current: number;
        let previous: number;
        
        switch (metricId) {
          case 'revenue':
            current = (50000000 + Math.random() * 100000000) * baseMultiplier;
            previous = current * (0.8 + Math.random() * 0.3);
            break;
          case 'growth':
            current = 0.05 + Math.random() * 0.35;
            previous = current * (0.7 + Math.random() * 0.5);
            break;
          case 'margin':
            current = 0.08 + Math.random() * 0.22;
            previous = current * (0.85 + Math.random() * 0.25);
            break;
          case 'headcount':
            current = Math.floor((100 + Math.random() * 500) * baseMultiplier);
            previous = Math.floor(current * (0.85 + Math.random() * 0.2));
            break;
          case 'arpu':
            current = (500 + Math.random() * 4500) * baseMultiplier;
            previous = current * (0.9 + Math.random() * 0.15);
            break;
          case 'churn':
            current = 0.02 + Math.random() * 0.12;
            previous = current * (0.8 + Math.random() * 0.4);
            break;
          case 'ltv':
            current = (5000 + Math.random() * 45000) * baseMultiplier;
            previous = current * (0.85 + Math.random() * 0.2);
            break;
          case 'cac':
            current = 500 + Math.random() * 2500;
            previous = current * (1 + Math.random() * 0.3);
            break;
          default:
            current = Math.random() * 1000000;
            previous = current * (0.8 + Math.random() * 0.4);
        }
        
        // Generate time series for trend analysis
        const timeSeries = Array.from({ length: 12 }, (_, i) => {
          const monthValue = previous + (current - previous) * (i / 11) + (Math.random() - 0.5) * current * 0.1;
          return {
            date: new Date(2024, i, 1).toISOString().split('T')[0],
            value: monthValue,
          };
        });
        
        metricsData[metricId] = {
          current,
          previous,
          change: current - previous,
          changePercent: (current - previous) / previous,
          timeSeries,
        };
      });
      
      return {
        id: entity.id,
        name: entity.name,
        type: entity.type,
        metrics: metricsData,
      };
    });
  }, []);
  
  // Generate benchmark data
  const generateBenchmarkData = useCallback((metrics: SelectedMetric[]) => {
    return metrics.map(metric => {
      const metricId = metric.id as InsightMetricType;
      const config = metricConfig[metricId];
      const thresholds = config.benchmarkThresholds;
      
      return {
        metric: metricId,
        industry: (thresholds.good + thresholds.fair) / 2,
        topQuartile: thresholds.excellent,
        median: thresholds.good,
        bottomQuartile: thresholds.poor,
      };
    });
  }, []);
  
  // Generate analysis using the insight engine
  const runAnalysis = useCallback(async () => {
    if (!selectedAnalysisType) return;
    
    setIsGenerating(true);
    
    try {
      // Simulate network delay for realistic UX
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Generate mock entity data
      const entityData = generateMockEntityData(selectedEntities, selectedMetrics);
      const metricIds = selectedMetrics.map(m => m.id as InsightMetricType);
      
      // Generate analysis using the insight engine
      const analysisResult = await generateAnalysis(
        selectedAnalysisType,
        entityData,
        metricIds,
        {
          benchmarks: generateBenchmarkData(selectedMetrics),
          timePeriod,
        }
      );
      
      // Transform to InsightResult format for the UI
      setResult({
        title: analysisResult.title,
        summary: analysisResult.summary,
        metrics: analysisResult.metrics.map(m => ({
          entity: m.entity,
          value: m.value,
          change: m.change,
          format: m.format,
        })),
        insights: analysisResult.insights.map(insight => insight.description),
        chartData: analysisResult.chartData,
        // Store full insights for detailed view
        fullInsights: analysisResult.insights,
      } as InsightResult & { fullInsights: Insight[] });
      
      setCurrentStep('results');
    } catch (error) {
      console.error('Analysis failed:', error);
    } finally {
      setIsGenerating(false);
    }
  }, [selectedEntities, selectedMetrics, selectedAnalysisType, timePeriod, generateMockEntityData, generateBenchmarkData]);
  
  // Navigation
  const canProceed = useMemo(() => {
    switch (currentStep) {
      case 'entities':
        return selectedEntities.length > 0 && selectedMetrics.length > 0;
      case 'analysis':
        return selectedAnalysisType !== null;
      default:
        return false;
    }
  }, [currentStep, selectedEntities, selectedMetrics, selectedAnalysisType]);
  
  const handleNext = () => {
    if (currentStep === 'entities') {
      setCurrentStep('analysis');
    } else if (currentStep === 'analysis') {
      runAnalysis();
    }
  };
  
  const handleBack = () => {
    if (currentStep === 'analysis') {
      setCurrentStep('entities');
    } else if (currentStep === 'results') {
      setCurrentStep('analysis');
      setResult(null);
    }
  };
  
  const handleReset = () => {
    setCurrentStep('entities');
    setSelectedEntities([]);
    setSelectedMetrics([]);
    setSelectedAnalysisType(null);
    setResult(null);
  };
  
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
                <h1 className="text-lg font-semibold text-gray-900">Insights Builder</h1>
                <p className="text-sm text-gray-500">Build custom analyses without code</p>
              </div>
            </div>
            
            {result && (
              <Button variant="outline" size="sm" onClick={handleReset}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Start Over
              </Button>
            )}
          </div>
          
          {/* Step Indicator */}
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
            <StepIndicator currentStep={currentStep} steps={steps} />
          </div>
        </div>
        
        {/* Main Content */}
        <div className="max-w-4xl mx-auto p-6">
          <AnimatePresence mode="wait">
            {/* Step 1: Select Entities & Metrics */}
            {currentStep === 'entities' && (
              <motion.div
                key="entities"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                {/* Entities */}
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">
                    1. Select Entities
                  </h2>
                  <EntitySelector
                    selectedEntities={selectedEntities}
                    onToggle={toggleEntity}
                  />
                </div>
                
                {/* Metrics */}
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">
                    2. Select Metrics
                  </h2>
                  <MetricSelector
                    selectedMetrics={selectedMetrics}
                    onToggle={toggleMetric}
                  />
                </div>
                
                {/* Time Period */}
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">
                    3. Time Period
                  </h2>
                  <div className="flex gap-2">
                    {[
                      { id: 'qtd', label: 'QTD' },
                      { id: 'ytd', label: 'YTD' },
                      { id: 'ttm', label: 'TTM' },
                      { id: 'custom', label: 'Custom' },
                    ].map((period) => (
                      <button
                        key={period.id}
                        onClick={() => setTimePeriod(period.id as TimePeriod)}
                        className={cn(
                          'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                          timePeriod === period.id
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        )}
                      >
                        {period.label}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
            
            {/* Step 2: Choose Analysis Type */}
            {currentStep === 'analysis' && (
              <motion.div
                key="analysis"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-xl border border-gray-200 p-6"
              >
                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                  Choose Analysis Type
                </h2>
                <AnalysisTypeSelector
                  selectedType={selectedAnalysisType}
                  onSelect={setSelectedAnalysisType}
                />
              </motion.div>
            )}
            
            {/* Step 3: Results */}
            {currentStep === 'results' && result && (
              <motion.div
                key="results"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <ResultsView
                  result={result}
                  onExport={() => console.log('Export')}
                  onShare={() => console.log('Share')}
                  onSave={() => console.log('Save')}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        
        {/* Footer Navigation */}
        {currentStep !== 'results' && (
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-6 py-4">
            <div className="max-w-4xl mx-auto flex items-center justify-between">
              <Button
                variant="outline"
                onClick={handleBack}
                disabled={currentStep === 'entities'}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              
              <Button
                onClick={handleNext}
                disabled={!canProceed || isGenerating}
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : currentStep === 'analysis' ? (
                  <>
                    <Play className="w-4 h-4 mr-2" />
                    Generate Analysis
                  </>
                ) : (
                  <>
                    Next
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
