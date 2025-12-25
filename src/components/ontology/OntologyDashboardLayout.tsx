import React, { useState, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { OntologyMapView } from './OntologyMapView';
import { getOntologyData } from '@/data/mockOntologyData';

interface OntologyDashboardLayoutProps {
  mode: 'ma' | 'treasury';
  listView?: React.ReactNode;
  className?: string;
}

export const OntologyDashboardLayout: React.FC<OntologyDashboardLayoutProps> = ({
  mode,
  listView,
  className,
}) => {
  const [currentView, setCurrentView] = useState<'graph' | 'list'>('graph');
  const [filteredNodeIds, setFilteredNodeIds] = useState<string[]>([]);

  const { nodes, edges } = useMemo(() => getOntologyData(mode), [mode]);

  // Handle Newton command bar queries
  const handleFilterGraph = (query: string, filters: any[]) => {
    console.log('Filter graph:', query, filters);
    // In production, this would filter the nodes based on the query
  };

  const handleExecuteAction = (action: string) => {
    console.log('Execute action:', action);
    // In production, this would trigger various actions (draft waiver, etc.)
  };

  const handleHighlightNodes = (nodeIds: string[]) => {
    setFilteredNodeIds(nodeIds);
  };

  return (
    <div className={cn("h-[calc(100vh-56px)] flex flex-col bg-slate-950", className)}>
      {/* Main Content */}
      <div className="flex-1 relative">
        {currentView === 'graph' ? (
          <OntologyMapView
            initialNodes={nodes}
            initialEdges={edges}
            mode={mode}
            onViewChange={setCurrentView}
            currentView={currentView}
          />
        ) : (
          <div className="h-full overflow-auto p-6">
            {listView || (
              <div className="text-center text-slate-500 py-20">
                List view not configured
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default OntologyDashboardLayout;
