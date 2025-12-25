import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Bookmark, 
  X, 
  Plus, 
  Trash2, 
  Edit3, 
  Check,
  Clock,
  Layers,
  LayoutGrid
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import type { SavedView } from '@/hooks/useSavedViews';
import type { OntologyFilters } from './OntologyFilterPanel';

interface SavedViewsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  savedViews: SavedView[];
  onSaveView: (name: string) => void;
  onLoadView: (view: SavedView) => void;
  onDeleteView: (viewId: string) => void;
  onRenameView: (viewId: string, newName: string) => void;
  currentViewMode: string;
  currentLayoutMode: string;
}

export const SavedViewsPanel = ({
  isOpen,
  onClose,
  savedViews,
  onSaveView,
  onLoadView,
  onDeleteView,
  onRenameView,
  currentViewMode,
  currentLayoutMode,
}: SavedViewsPanelProps) => {
  const [newViewName, setNewViewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleSave = () => {
    if (newViewName.trim()) {
      onSaveView(newViewName.trim());
      setNewViewName('');
      setIsCreating(false);
    }
  };

  const handleRename = (viewId: string) => {
    if (editingName.trim()) {
      onRenameView(viewId, editingName.trim());
      setEditingId(null);
      setEditingName('');
    }
  };

  const startEditing = (view: SavedView) => {
    setEditingId(view.id);
    setEditingName(view.name);
  };

  const getFilterSummary = (filters: OntologyFilters) => {
    const parts: string[] = [];
    const { verificationStatus, amountRange, dateRange } = filters;
    
    const allStatusSelected = Object.values(verificationStatus).every(v => v);
    if (!allStatusSelected) {
      const selected = Object.entries(verificationStatus)
        .filter(([_, v]) => v)
        .map(([k]) => k);
      parts.push(`${selected.length} status`);
    }
    
    if (amountRange.enabled) parts.push('amount');
    if (dateRange.enabled && (dateRange.start || dateRange.end)) parts.push('date');
    
    return parts.length ? parts.join(', ') : 'No filters';
  };

  const viewModeLabels: Record<string, string> = {
    ontology: 'Full Ontology',
    recipients: 'Recipients',
    documents: 'Documents',
    'money-flow': 'Money Flow',
    discrepancies: 'Discrepancies',
    verification: 'Verification',
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="absolute top-4 right-4 z-50 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                <Bookmark className="h-4 w-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Saved Views</h3>
                <p className="text-xs text-slate-500">{savedViews.length} view(s) saved</p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Create New View */}
          <div className="p-3 border-b border-slate-100 bg-slate-50/50">
            {isCreating ? (
              <div className="flex items-center gap-2">
                <Input
                  placeholder="View name..."
                  value={newViewName}
                  onChange={(e) => setNewViewName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                  className="h-8 text-sm"
                  autoFocus
                />
                <Button size="sm" onClick={handleSave} className="h-8 px-3">
                  <Check className="h-3.5 w-3.5" />
                </Button>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  onClick={() => { setIsCreating(false); setNewViewName(''); }}
                  className="h-8 px-2"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            ) : (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setIsCreating(true)}
                className="w-full h-8 text-xs"
              >
                <Plus className="h-3.5 w-3.5 mr-1.5" />
                Save Current View
              </Button>
            )}
            {isCreating && (
              <p className="text-[10px] text-slate-400 mt-2">
                Saves: {viewModeLabels[currentViewMode] || currentViewMode}, {currentLayoutMode} layout, current filters
              </p>
            )}
          </div>

          {/* Saved Views List */}
          <ScrollArea className="max-h-[320px]">
            <div className="p-2 space-y-1.5">
              {savedViews.length === 0 ? (
                <div className="py-8 text-center">
                  <Bookmark className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm text-slate-500">No saved views yet</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Save your current configuration for quick access
                  </p>
                </div>
              ) : (
                savedViews.map((view) => (
                  <motion.div
                    key={view.id}
                    layout
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="group p-3 rounded-xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50/50 transition-all cursor-pointer"
                    onClick={() => editingId !== view.id && onLoadView(view)}
                  >
                    {editingId === view.id ? (
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <Input
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleRename(view.id)}
                          className="h-7 text-sm"
                          autoFocus
                        />
                        <Button size="sm" onClick={() => handleRename(view.id)} className="h-7 px-2">
                          <Check className="h-3 w-3" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          onClick={() => { setEditingId(null); setEditingName(''); }}
                          className="h-7 px-2"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="text-sm font-medium text-slate-800 truncate max-w-[180px]">
                            {view.name}
                          </h4>
                          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => { e.stopPropagation(); startEditing(view); }}
                              className="h-6 w-6"
                            >
                              <Edit3 className="h-3 w-3 text-slate-400" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => { e.stopPropagation(); onDeleteView(view.id); }}
                              className="h-6 w-6 hover:text-red-500"
                            >
                              <Trash2 className="h-3 w-3 text-slate-400" />
                            </Button>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge variant="outline" className="h-5 text-[10px] bg-blue-50 text-blue-700 border-blue-200">
                            <LayoutGrid className="h-2.5 w-2.5 mr-1" />
                            {viewModeLabels[view.viewMode] || view.viewMode}
                          </Badge>
                          <Badge variant="outline" className="h-5 text-[10px] bg-slate-50 text-slate-600">
                            <Layers className="h-2.5 w-2.5 mr-1" />
                            {view.layoutMode}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between mt-2 text-[10px] text-slate-400">
                          <span className="flex items-center gap-1">
                            <Clock className="h-2.5 w-2.5" />
                            {format(new Date(view.createdAt), 'MMM d, h:mm a')}
                          </span>
                          <span>{getFilterSummary(view.filters)}</span>
                        </div>
                      </>
                    )}
                  </motion.div>
                ))
              )}
            </div>
          </ScrollArea>

          {/* Footer */}
          <div className="p-3 border-t border-slate-100 bg-slate-50/50">
            <p className="text-[10px] text-slate-400 text-center">
              Views are stored locally on this device
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
