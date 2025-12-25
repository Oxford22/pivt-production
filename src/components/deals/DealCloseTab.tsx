import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  ChevronRight,
  ChevronDown,
  Settings2,
  Filter,
  Download,
  RefreshCw,
  Calendar,
  Users,
  FileText,
  Shield,
  Zap,
  Target,
  Flag,
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  MessageSquare,
  Bell,
  Send,
  Paperclip,
  MoreHorizontal,
  ArrowRight,
  Circle,
  CheckCheck,
  Timer,
  Milestone,
  GitBranch,
  Workflow,
  ListChecks,
  ClipboardCheck,
  UserCheck,
  Building2,
  Banknote,
  Lock,
  Unlock,
  Eye,
  Edit3,
  Trash2,
  Plus,
  ExternalLink,
  Copy,
  Share2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useOntologyStore } from '@/lib/ontology/store';
import { useCloseOntology } from '@/hooks/useOntologyTabs';

interface DealCloseTabProps {
  dealId: string;
}

interface ClosingTask {
  id: string;
  title: string;
  description: string;
  category: 'legal' | 'financial' | 'compliance' | 'operational' | 'signature';
  status: 'completed' | 'in_progress' | 'pending' | 'blocked' | 'skipped';
  priority: 'critical' | 'high' | 'medium' | 'low';
  assignee?: string;
  dueDate?: string;
  completedDate?: string;
  dependencies?: string[];
  blockers?: string[];
  subtasks?: { id: string; title: string; completed: boolean }[];
  comments?: { user: string; text: string; timestamp: string }[];
  attachments?: string[];
}

interface ClosingMilestone {
  id: string;
  name: string;
  date: string;
  status: 'completed' | 'current' | 'upcoming' | 'at_risk';
  tasks: number;
  completedTasks: number;
}

interface ClosingWorkstream {
  id: string;
  name: string;
  owner: string;
  progress: number;
  status: 'on_track' | 'at_risk' | 'delayed' | 'completed';
  tasks: ClosingTask[];
}

// Generate closing data
const generateClosingData = (dealId: string) => {
  return {
    summary: {
      totalTasks: 156,
      completedTasks: 112,
      inProgressTasks: 24,
      blockedTasks: 3,
      pendingTasks: 17,
      overallProgress: 72,
      daysToClose: 8,
      expectedCloseDate: '2024-12-28',
      criticalPath: ['Final SPA Execution', 'Escrow Funding', 'Wire Instructions'],
    },
    milestones: [
      { id: 'm1', name: 'Due Diligence Complete', date: '2024-12-10', status: 'completed', tasks: 45, completedTasks: 45 },
      { id: 'm2', name: 'Definitive Agreements', date: '2024-12-15', status: 'completed', tasks: 28, completedTasks: 28 },
      { id: 'm3', name: 'Regulatory Approvals', date: '2024-12-18', status: 'completed', tasks: 12, completedTasks: 12 },
      { id: 'm4', name: 'Pre-Closing', date: '2024-12-22', status: 'current', tasks: 35, completedTasks: 27 },
      { id: 'm5', name: 'Closing Day', date: '2024-12-28', status: 'upcoming', tasks: 24, completedTasks: 0 },
      { id: 'm6', name: 'Post-Closing', date: '2025-01-05', status: 'upcoming', tasks: 12, completedTasks: 0 },
    ] as ClosingMilestone[],
    workstreams: [
      {
        id: 'ws1',
        name: 'Legal & Documentation',
        owner: 'Sarah Chen',
        progress: 85,
        status: 'on_track',
        tasks: [
          { id: 't1', title: 'Final SPA Review', description: 'Complete final review of Stock Purchase Agreement', category: 'legal', status: 'completed', priority: 'critical', assignee: 'Sarah Chen', dueDate: '2024-12-20', completedDate: '2024-12-19', subtasks: [{ id: 's1', title: 'Review representations', completed: true }, { id: 's2', title: 'Review warranties', completed: true }, { id: 's3', title: 'Review indemnities', completed: true }] },
          { id: 't2', title: 'Disclosure Schedule Updates', description: 'Finalize all disclosure schedules', category: 'legal', status: 'in_progress', priority: 'high', assignee: 'Mike Johnson', dueDate: '2024-12-22', subtasks: [{ id: 's4', title: 'Schedule 3.1 - Organization', completed: true }, { id: 's5', title: 'Schedule 3.4 - Capitalization', completed: true }, { id: 's6', title: 'Schedule 3.7 - Material Contracts', completed: false }] },
          { id: 't3', title: 'Escrow Agreement Execution', description: 'Execute escrow agreement with Computershare', category: 'legal', status: 'pending', priority: 'critical', assignee: 'Sarah Chen', dueDate: '2024-12-24', dependencies: ['t2'] },
        ],
      },
      {
        id: 'ws2',
        name: 'Financial & Treasury',
        owner: 'David Park',
        progress: 68,
        status: 'at_risk',
        tasks: [
          { id: 't4', title: 'Wire Instructions Collection', description: 'Collect and verify all recipient wire instructions', category: 'financial', status: 'in_progress', priority: 'critical', assignee: 'Emily Davis', dueDate: '2024-12-23', subtasks: [{ id: 's7', title: 'Shareholder wires (289/312)', completed: false }, { id: 's8', title: 'Option holder wires (45/67)', completed: false }] },
          { id: 't5', title: 'Funds Flow Memo', description: 'Prepare and distribute funds flow memorandum', category: 'financial', status: 'completed', priority: 'high', assignee: 'David Park', dueDate: '2024-12-20', completedDate: '2024-12-20' },
          { id: 't6', title: 'Escrow Funding', description: 'Fund escrow account with $45M', category: 'financial', status: 'pending', priority: 'critical', assignee: 'David Park', dueDate: '2024-12-27', dependencies: ['t3', 't4'], blockers: ['Awaiting final wire instructions'] },
        ],
      },
      {
        id: 'ws3',
        name: 'Compliance & KYC',
        owner: 'Lisa Wong',
        progress: 94,
        status: 'on_track',
        tasks: [
          { id: 't7', title: 'OFAC Screening', description: 'Complete OFAC screening for all recipients', category: 'compliance', status: 'completed', priority: 'critical', assignee: 'Lisa Wong', dueDate: '2024-12-18', completedDate: '2024-12-17' },
          { id: 't8', title: 'KYC Verification', description: 'Verify KYC for all recipients over $100K', category: 'compliance', status: 'in_progress', priority: 'high', assignee: 'James Miller', dueDate: '2024-12-22', subtasks: [{ id: 's9', title: 'Tier 1 recipients (156/156)', completed: true }, { id: 's10', title: 'Tier 2 recipients (89/98)', completed: false }] },
          { id: 't9', title: 'Tax Withholding Setup', description: 'Configure tax withholding for international recipients', category: 'compliance', status: 'blocked', priority: 'high', assignee: 'Lisa Wong', dueDate: '2024-12-21', blockers: ['Missing W-8BEN forms from 3 recipients'] },
        ],
      },
      {
        id: 'ws4',
        name: 'Signatures & Execution',
        owner: 'Robert Kim',
        progress: 45,
        status: 'on_track',
        tasks: [
          { id: 't10', title: 'Board Resolutions', description: 'Obtain board resolutions from buyer and target', category: 'signature', status: 'completed', priority: 'critical', assignee: 'Robert Kim', dueDate: '2024-12-19', completedDate: '2024-12-18' },
          { id: 't11', title: 'Officer Certificates', description: 'Prepare and execute officer certificates', category: 'signature', status: 'in_progress', priority: 'high', assignee: 'Robert Kim', dueDate: '2024-12-24' },
          { id: 't12', title: 'Closing Signature Pages', description: 'Collect all closing signature pages', category: 'signature', status: 'pending', priority: 'critical', assignee: 'Robert Kim', dueDate: '2024-12-27', dependencies: ['t11'] },
        ],
      },
    ] as ClosingWorkstream[],
    recentActivity: [
      { id: 'a1', action: 'Task completed', entity: 'OFAC Screening', user: 'Lisa Wong', timestamp: '2 hours ago' },
      { id: 'a2', action: 'Comment added', entity: 'Wire Instructions Collection', user: 'Emily Davis', timestamp: '3 hours ago' },
      { id: 'a3', action: 'Blocker added', entity: 'Tax Withholding Setup', user: 'Lisa Wong', timestamp: '5 hours ago' },
      { id: 'a4', action: 'Subtask completed', entity: 'Disclosure Schedule Updates', user: 'Mike Johnson', timestamp: '6 hours ago' },
      { id: 'a5', action: 'Document uploaded', entity: 'Funds Flow Memo', user: 'David Park', timestamp: '8 hours ago' },
    ],
    blockers: [
      { id: 'b1', task: 'Tax Withholding Setup', description: 'Missing W-8BEN forms from 3 recipients', severity: 'high', owner: 'Lisa Wong', daysBlocked: 2 },
      { id: 'b2', task: 'Wire Instructions Collection', description: '23 recipients have not submitted wire instructions', severity: 'critical', owner: 'Emily Davis', daysBlocked: 1 },
      { id: 'b3', task: 'Escrow Funding', description: 'Awaiting final wire instructions verification', severity: 'medium', owner: 'David Park', daysBlocked: 0 },
    ],
  };
};

const getCategoryIcon = (category: string) => {
  switch (category) {
    case 'legal': return <FileText className="h-4 w-4" />;
    case 'financial': return <Banknote className="h-4 w-4" />;
    case 'compliance': return <Shield className="h-4 w-4" />;
    case 'operational': return <Settings2 className="h-4 w-4" />;
    case 'signature': return <Edit3 className="h-4 w-4" />;
    default: return <ListChecks className="h-4 w-4" />;
  }
};

const getCategoryColor = (category: string) => {
  switch (category) {
    case 'legal': return 'text-purple-500 bg-purple-500/10';
    case 'financial': return 'text-emerald-500 bg-emerald-500/10';
    case 'compliance': return 'text-blue-500 bg-blue-500/10';
    case 'operational': return 'text-orange-500 bg-orange-500/10';
    case 'signature': return 'text-pink-500 bg-pink-500/10';
    default: return 'text-muted-foreground bg-muted';
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'completed': return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30';
    case 'in_progress': return 'text-blue-500 bg-blue-500/10 border-blue-500/30';
    case 'pending': return 'text-slate-500 bg-slate-500/10 border-slate-500/30';
    case 'blocked': return 'text-red-500 bg-red-500/10 border-red-500/30';
    case 'skipped': return 'text-slate-400 bg-slate-400/10 border-slate-400/30';
    case 'on_track': return 'text-emerald-500 bg-emerald-500/10';
    case 'at_risk': return 'text-amber-500 bg-amber-500/10';
    case 'delayed': return 'text-red-500 bg-red-500/10';
    case 'current': return 'text-blue-500 bg-blue-500/10';
    case 'upcoming': return 'text-slate-500 bg-slate-500/10';
    default: return 'text-muted-foreground bg-muted';
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'completed': return <CheckCircle2 className="h-4 w-4" />;
    case 'in_progress': return <Clock className="h-4 w-4" />;
    case 'pending': return <Circle className="h-4 w-4" />;
    case 'blocked': return <XCircle className="h-4 w-4" />;
    case 'skipped': return <SkipForward className="h-4 w-4" />;
    default: return null;
  }
};

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'critical': return 'text-red-500 bg-red-500/10';
    case 'high': return 'text-orange-500 bg-orange-500/10';
    case 'medium': return 'text-amber-500 bg-amber-500/10';
    case 'low': return 'text-slate-500 bg-slate-500/10';
    default: return 'text-muted-foreground bg-muted';
  }
};

export function DealCloseTab({ dealId }: DealCloseTabProps) {
  const [viewMode, setViewMode] = useState<'timeline' | 'workstreams' | 'tasks' | 'blockers'>('timeline');
  const [selectedTask, setSelectedTask] = useState<ClosingTask | null>(null);
  const [taskFilter, setTaskFilter] = useState<'all' | 'my_tasks' | 'critical' | 'blocked'>('all');
  const [expandedWorkstreams, setExpandedWorkstreams] = useState<Set<string>>(new Set(['ws1', 'ws2']));
  const [showSettings, setShowSettings] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showAddTask, setShowAddTask] = useState(false);

  // Ontology data integration
  const {
    closeProgress: ontologyProgress,
    blockers: ontologyBlockers,
    blockerCount,
    criticalBlockers,
    actionsByCategory,
    actionsByStatus,
    criticalPath,
    milestones: ontologyMilestones,
    teamWorkload,
    allActions,
  } = useCloseOntology();
  
  // Use ontology data if available, otherwise fall back to generated data
  const data = useMemo(() => {
    const generated = generateClosingData(dealId);
    
    // If we have ontology data, merge it with generated data
    if (ontologyProgress.total > 0) {
      return {
        ...generated,
        progress: {
          ...generated.progress,
          total: ontologyProgress.total,
          completed: ontologyProgress.completed,
          inProgress: ontologyProgress.inProgress,
          blocked: ontologyProgress.blocked,
          percentage: ontologyProgress.percentage,
          daysRemaining: ontologyProgress.daysToClose || generated.progress.daysRemaining,
          expectedClose: ontologyProgress.expectedCloseDate || generated.progress.expectedClose,
        },
        blockers: ontologyBlockers.length > 0 
          ? ontologyBlockers.map(b => ({
              id: b.id,
              type: b.type,
              severity: b.severity,
              title: b.title,
              description: b.description,
              owner: b.assignee,
              dueDate: b.dueDate,
              status: 'open',
            }))
          : generated.blockers,
      };
    }
    
    return generated;
  }, [dealId, ontologyProgress, ontologyBlockers]);

  const toggleWorkstream = (id: string) => {
    setExpandedWorkstreams(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsRefreshing(false);
  };

  const allTasks = useMemo(() => {
    return data.workstreams.flatMap(ws => ws.tasks);
  }, [data.workstreams]);

  const filteredTasks = useMemo(() => {
    switch (taskFilter) {
      case 'critical':
        return allTasks.filter(t => t.priority === 'critical');
      case 'blocked':
        return allTasks.filter(t => t.status === 'blocked');
      case 'my_tasks':
        return allTasks.filter(t => t.assignee === 'Sarah Chen'); // Would use actual user
      default:
        return allTasks;
    }
  }, [allTasks, taskFilter]);

  return (
    <div className="space-y-6">
      {/* Header with Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as typeof viewMode)}>
            <TabsList className="bg-muted/50">
              <TabsTrigger value="timeline" className="gap-2">
                <Milestone className="h-4 w-4" />
                Timeline
              </TabsTrigger>
              <TabsTrigger value="workstreams" className="gap-2">
                <Workflow className="h-4 w-4" />
                Workstreams
              </TabsTrigger>
              <TabsTrigger value="tasks" className="gap-2">
                <ListChecks className="h-4 w-4" />
                All Tasks
              </TabsTrigger>
              <TabsTrigger value="blockers" className="gap-2 relative">
                <AlertTriangle className="h-4 w-4" />
                Blockers
                {data.blockers.length > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-[10px] text-white flex items-center justify-center">
                    {data.blockers.length}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="flex items-center gap-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                >
                  <RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Refresh data</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                Filter
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>Task Filter</DropdownMenuLabel>
              <DropdownMenuCheckboxItem
                checked={taskFilter === 'all'}
                onCheckedChange={() => setTaskFilter('all')}
              >
                All Tasks
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={taskFilter === 'my_tasks'}
                onCheckedChange={() => setTaskFilter('my_tasks')}
              >
                My Tasks
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={taskFilter === 'critical'}
                onCheckedChange={() => setTaskFilter('critical')}
              >
                Critical Only
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={taskFilter === 'blocked'}
                onCheckedChange={() => setTaskFilter('blocked')}
              >
                Blocked Only
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Dialog open={showAddTask} onOpenChange={setShowAddTask}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Task
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Task</DialogTitle>
                <DialogDescription>
                  Create a new closing task
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label>Task Title</Label>
                  <Input placeholder="Enter task title" className="mt-1" />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea placeholder="Enter task description" className="mt-1" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Category</Label>
                    <Select>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="legal">Legal</SelectItem>
                        <SelectItem value="financial">Financial</SelectItem>
                        <SelectItem value="compliance">Compliance</SelectItem>
                        <SelectItem value="operational">Operational</SelectItem>
                        <SelectItem value="signature">Signature</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Priority</Label>
                    <Select>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select priority" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="critical">Critical</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="low">Low</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Assignee</Label>
                    <Select>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select assignee" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sarah">Sarah Chen</SelectItem>
                        <SelectItem value="david">David Park</SelectItem>
                        <SelectItem value="lisa">Lisa Wong</SelectItem>
                        <SelectItem value="robert">Robert Kim</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Due Date</Label>
                    <Input type="date" className="mt-1" />
                  </div>
                </div>
              </div>
              <DialogFooter className="mt-6">
                <Button variant="outline" onClick={() => setShowAddTask(false)}>Cancel</Button>
                <Button>Create Task</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-6 gap-4">
        <Card className="col-span-2 bg-gradient-to-br from-primary/5 to-primary/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Overall Progress
              </span>
              <Badge variant="outline" className="text-primary">
                {data.summary.daysToClose} days to close
              </Badge>
            </div>
            <div className="text-4xl font-bold mb-2">{data.summary.overallProgress}%</div>
            <Progress value={data.summary.overallProgress} className="h-2" />
            <div className="flex justify-between mt-2 text-xs text-muted-foreground">
              <span>{data.summary.completedTasks} completed</span>
              <span>{data.summary.totalTasks - data.summary.completedTasks} remaining</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                In Progress
              </span>
              <Clock className="h-4 w-4 text-blue-500" />
            </div>
            <div className="text-3xl font-bold text-blue-600">{data.summary.inProgressTasks}</div>
            <div className="text-xs text-muted-foreground mt-1">Active tasks</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Pending
              </span>
              <Circle className="h-4 w-4 text-slate-500" />
            </div>
            <div className="text-3xl font-bold">{data.summary.pendingTasks}</div>
            <div className="text-xs text-muted-foreground mt-1">Not started</div>
          </CardContent>
        </Card>
        <Card className="bg-red-500/5 border-red-500/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Blocked
              </span>
              <XCircle className="h-4 w-4 text-red-500" />
            </div>
            <div className="text-3xl font-bold text-red-600">{data.summary.blockedTasks}</div>
            <div className="text-xs text-muted-foreground mt-1">Need attention</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Close Date
              </span>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="text-xl font-bold">Dec 28</div>
            <div className="text-xs text-muted-foreground mt-1">Expected closing</div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <AnimatePresence mode="wait">
        {viewMode === 'timeline' && (
          <motion.div
            key="timeline"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Milestone Timeline */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Closing Milestones</CardTitle>
                <CardDescription>Key dates and deliverables</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="relative">
                  {/* Timeline line */}
                  <div className="absolute top-6 left-0 right-0 h-1 bg-muted rounded-full" />
                  <div 
                    className="absolute top-6 left-0 h-1 bg-primary rounded-full transition-all"
                    style={{ width: `${(data.milestones.filter(m => m.status === 'completed').length / data.milestones.length) * 100}%` }}
                  />
                  
                  {/* Milestones */}
                  <div className="relative flex justify-between">
                    {data.milestones.map((milestone, index) => (
                      <div key={milestone.id} className="flex flex-col items-center" style={{ width: `${100 / data.milestones.length}%` }}>
                        <div className={cn(
                          "w-12 h-12 rounded-full flex items-center justify-center border-4 bg-background z-10",
                          milestone.status === 'completed' && "border-emerald-500 bg-emerald-500/10",
                          milestone.status === 'current' && "border-blue-500 bg-blue-500/10",
                          milestone.status === 'upcoming' && "border-muted",
                          milestone.status === 'at_risk' && "border-amber-500 bg-amber-500/10"
                        )}>
                          {milestone.status === 'completed' ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                          ) : milestone.status === 'current' ? (
                            <Clock className="h-5 w-5 text-blue-500" />
                          ) : milestone.status === 'at_risk' ? (
                            <AlertTriangle className="h-5 w-5 text-amber-500" />
                          ) : (
                            <Circle className="h-5 w-5 text-muted-foreground" />
                          )}
                        </div>
                        <div className="mt-3 text-center">
                          <div className="font-medium text-sm">{milestone.name}</div>
                          <div className="text-xs text-muted-foreground">{milestone.date}</div>
                          <div className="text-xs text-muted-foreground mt-1">
                            {milestone.completedTasks}/{milestone.tasks} tasks
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Critical Path */}
            <Card className="bg-amber-500/5 border-amber-500/20">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Flag className="h-4 w-4 text-amber-500" />
                  <CardTitle className="text-base">Critical Path</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  {data.summary.criticalPath.map((item, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Badge variant="outline" className="bg-background">
                        {item}
                      </Badge>
                      {index < data.summary.criticalPath.length - 1 && (
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[200px]">
                  <div className="space-y-3">
                    {data.recentActivity.map((activity) => (
                      <div key={activity.id} className="flex items-start gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs">
                            {activity.user.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm">
                            <span className="font-medium">{activity.user}</span>
                            <span className="text-muted-foreground"> {activity.action} </span>
                            <span className="font-medium">{activity.entity}</span>
                          </div>
                          <div className="text-xs text-muted-foreground">{activity.timestamp}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {viewMode === 'workstreams' && (
          <motion.div
            key="workstreams"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {data.workstreams.map((workstream) => (
              <Card key={workstream.id}>
                <Collapsible
                  open={expandedWorkstreams.has(workstream.id)}
                  onOpenChange={() => toggleWorkstream(workstream.id)}
                >
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {expandedWorkstreams.has(workstream.id) ? (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                          )}
                          <div>
                            <CardTitle className="text-base">{workstream.name}</CardTitle>
                            <CardDescription>Owner: {workstream.owner}</CardDescription>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <Badge className={getStatusColor(workstream.status)}>
                            {workstream.status.replace('_', ' ')}
                          </Badge>
                          <div className="flex items-center gap-2">
                            <Progress value={workstream.progress} className="w-24 h-2" />
                            <span className="text-sm font-medium">{workstream.progress}%</span>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="pt-0">
                      <div className="space-y-3">
                        {workstream.tasks.map((task) => (
                          <Dialog key={task.id}>
                            <DialogTrigger asChild>
                              <div 
                                className={cn(
                                  "p-4 rounded-lg border cursor-pointer transition-all hover:shadow-md",
                                  task.status === 'blocked' && "bg-red-500/5 border-red-500/20"
                                )}
                              >
                                <div className="flex items-start justify-between">
                                  <div className="flex items-start gap-3">
                                    <div className={cn(
                                      "p-1.5 rounded",
                                      getStatusColor(task.status)
                                    )}>
                                      {getStatusIcon(task.status)}
                                    </div>
                                    <div>
                                      <div className="font-medium">{task.title}</div>
                                      <div className="text-sm text-muted-foreground mt-0.5">
                                        {task.description}
                                      </div>
                                      {task.subtasks && task.subtasks.length > 0 && (
                                        <div className="flex items-center gap-2 mt-2">
                                          <Progress 
                                            value={(task.subtasks.filter(s => s.completed).length / task.subtasks.length) * 100} 
                                            className="w-24 h-1.5" 
                                          />
                                          <span className="text-xs text-muted-foreground">
                                            {task.subtasks.filter(s => s.completed).length}/{task.subtasks.length} subtasks
                                          </span>
                                        </div>
                                      )}
                                      {task.blockers && task.blockers.length > 0 && (
                                        <div className="flex items-center gap-1 mt-2 text-xs text-red-500">
                                          <AlertTriangle className="h-3 w-3" />
                                          {task.blockers[0]}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Badge className={getPriorityColor(task.priority)}>
                                      {task.priority}
                                    </Badge>
                                    <Badge className={getCategoryColor(task.category)}>
                                      {getCategoryIcon(task.category)}
                                      <span className="ml-1">{task.category}</span>
                                    </Badge>
                                    {task.dueDate && (
                                      <span className="text-xs text-muted-foreground">
                                        Due {task.dueDate}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl">
                              <DialogHeader>
                                <div className="flex items-center gap-2">
                                  <Badge className={getStatusColor(task.status)}>
                                    {getStatusIcon(task.status)}
                                    <span className="ml-1">{task.status.replace('_', ' ')}</span>
                                  </Badge>
                                  <Badge className={getPriorityColor(task.priority)}>
                                    {task.priority}
                                  </Badge>
                                </div>
                                <DialogTitle className="mt-2">{task.title}</DialogTitle>
                                <DialogDescription>{task.description}</DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4 mt-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <Label className="text-muted-foreground">Assignee</Label>
                                    <div className="flex items-center gap-2 mt-1">
                                      <Avatar className="h-6 w-6">
                                        <AvatarFallback className="text-xs">
                                          {task.assignee?.split(' ').map(n => n[0]).join('')}
                                        </AvatarFallback>
                                      </Avatar>
                                      <span className="font-medium">{task.assignee}</span>
                                    </div>
                                  </div>
                                  <div>
                                    <Label className="text-muted-foreground">Due Date</Label>
                                    <div className="font-medium mt-1">{task.dueDate}</div>
                                  </div>
                                </div>

                                {task.subtasks && task.subtasks.length > 0 && (
                                  <>
                                    <Separator />
                                    <div>
                                      <Label className="text-muted-foreground mb-2 block">Subtasks</Label>
                                      <div className="space-y-2">
                                        {task.subtasks.map((subtask) => (
                                          <div key={subtask.id} className="flex items-center gap-2">
                                            <Checkbox checked={subtask.completed} />
                                            <span className={cn(
                                              "text-sm",
                                              subtask.completed && "line-through text-muted-foreground"
                                            )}>
                                              {subtask.title}
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  </>
                                )}

                                {task.blockers && task.blockers.length > 0 && (
                                  <>
                                    <Separator />
                                    <div>
                                      <Label className="text-muted-foreground mb-2 block">Blockers</Label>
                                      <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                                        <div className="flex items-center gap-2 text-red-600">
                                          <AlertTriangle className="h-4 w-4" />
                                          {task.blockers[0]}
                                        </div>
                                      </div>
                                    </div>
                                  </>
                                )}

                                <Separator />
                                <div className="flex gap-2">
                                  <Button variant="outline" className="flex-1">
                                    <MessageSquare className="h-4 w-4 mr-2" />
                                    Add Comment
                                  </Button>
                                  <Button variant="outline" className="flex-1">
                                    <Paperclip className="h-4 w-4 mr-2" />
                                    Attach File
                                  </Button>
                                  <Button className="flex-1">
                                    <CheckCircle2 className="h-4 w-4 mr-2" />
                                    Mark Complete
                                  </Button>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                        ))}
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Collapsible>
              </Card>
            ))}
          </motion.div>
        )}

        {viewMode === 'tasks' && (
          <motion.div
            key="tasks"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">All Tasks</CardTitle>
                  <Badge variant="outline">{filteredTasks.length} tasks</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[500px]">
                  <div className="space-y-2">
                    {filteredTasks.map((task) => (
                      <div 
                        key={task.id}
                        className={cn(
                          "p-3 rounded-lg border cursor-pointer transition-all hover:bg-muted/50",
                          task.status === 'blocked' && "bg-red-500/5 border-red-500/20"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Checkbox checked={task.status === 'completed'} />
                            <div>
                              <div className={cn(
                                "font-medium",
                                task.status === 'completed' && "line-through text-muted-foreground"
                              )}>
                                {task.title}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {task.assignee} • Due {task.dueDate}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge className={getPriorityColor(task.priority)} variant="outline">
                              {task.priority}
                            </Badge>
                            <Badge className={getStatusColor(task.status)}>
                              {task.status.replace('_', ' ')}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {viewMode === 'blockers' && (
          <motion.div
            key="blockers"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {data.blockers.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto mb-4" />
                  <h3 className="font-medium text-lg mb-2">No Active Blockers</h3>
                  <p className="text-muted-foreground">All tasks are progressing smoothly</p>
                </CardContent>
              </Card>
            ) : (
              data.blockers.map((blocker) => (
                <Card key={blocker.id} className="bg-red-500/5 border-red-500/20">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-red-500/10">
                          <AlertTriangle className="h-5 w-5 text-red-500" />
                        </div>
                        <div>
                          <div className="font-medium">{blocker.task}</div>
                          <div className="text-sm text-muted-foreground mt-1">
                            {blocker.description}
                          </div>
                          <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              {blocker.owner}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              Blocked for {blocker.daysBlocked} days
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={cn(
                          blocker.severity === 'critical' && "bg-red-500/10 text-red-500",
                          blocker.severity === 'high' && "bg-orange-500/10 text-orange-500",
                          blocker.severity === 'medium' && "bg-amber-500/10 text-amber-500"
                        )}>
                          {blocker.severity}
                        </Badge>
                        <Button size="sm">Resolve</Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
