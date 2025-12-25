import { useState } from 'react';
import { motion } from 'framer-motion';
import { Download, Filter, ChevronDown, ChevronRight, CheckCircle, XCircle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface LogEntry {
  id: string;
  timestamp: Date;
  integration: string;
  event: string;
  status: 'success' | 'failed' | 'pending';
  responseTime: number;
  details?: {
    request?: object;
    response?: object;
    error?: string;
  };
}

// Mock log data
const mockLogs: LogEntry[] = [
  {
    id: '1',
    timestamp: new Date('2024-12-15T14:23:01'),
    integration: 'Carta',
    event: 'sync_cap_table',
    status: 'success',
    responseTime: 234,
    details: {
      request: { action: 'sync', company_id: 'comp_123' },
      response: { synced: 2451, updated: 12, errors: 0 },
    },
  },
  {
    id: '2',
    timestamp: new Date('2024-12-15T14:22:45'),
    integration: 'Plaid',
    event: 'verify_account',
    status: 'success',
    responseTime: 1203,
    details: {
      request: { account_id: 'acc_xyz', verification_type: 'micro_deposits' },
      response: { verified: true, account_name: 'Chase ***4521' },
    },
  },
  {
    id: '3',
    timestamp: new Date('2024-12-15T14:21:30'),
    integration: 'Modern Treasury',
    event: 'initiate_payment',
    status: 'failed',
    responseTime: 89,
    details: {
      request: { amount: 125000, recipient: 'rec_abc' },
      error: 'Insufficient funds in source account',
    },
  },
  {
    id: '4',
    timestamp: new Date('2024-12-15T14:20:15'),
    integration: 'Persona',
    event: 'kyc_verification',
    status: 'success',
    responseTime: 3421,
    details: {
      request: { inquiry_id: 'inq_123' },
      response: { status: 'approved', checks_passed: ['id_document', 'selfie', 'watchlist'] },
    },
  },
  {
    id: '5',
    timestamp: new Date('2024-12-15T14:19:00'),
    integration: 'Datasite',
    event: 'document_sync',
    status: 'pending',
    responseTime: 0,
    details: {
      request: { folder_id: 'folder_xyz', sync_type: 'incremental' },
    },
  },
  {
    id: '6',
    timestamp: new Date('2024-12-15T14:15:30'),
    integration: 'Alloy',
    event: 'compliance_check',
    status: 'success',
    responseTime: 567,
    details: {
      request: { entity_id: 'ent_789', check_type: 'aml_screening' },
      response: { risk_score: 12, alerts: 0, status: 'clear' },
    },
  },
];

export default function AdminLogs() {
  const [logs] = useState<LogEntry[]>(mockLogs);
  const [dateRange, setDateRange] = useState('24h');
  const [integrationFilter, setIntegrationFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const toggleRow = (id: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const filteredLogs = logs.filter(log => {
    if (integrationFilter !== 'all' && log.integration !== integrationFilter) return false;
    if (statusFilter !== 'all' && log.status !== statusFilter) return false;
    return true;
  });

  const handleExport = () => {
    toast.success('Exporting logs to CSV...');
    // Simulate export
    setTimeout(() => {
      toast.success('Logs exported successfully');
    }, 1500);
  };

  const StatusIcon = ({ status }: { status: LogEntry['status'] }) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-emerald-400" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-400" />;
      case 'pending':
        return <Clock className="w-4 h-4 text-amber-400" />;
    }
  };

  const integrations = [...new Set(logs.map(l => l.integration))];

  return (
    <div className="p-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-8"
      >
        <div>
          <h1 className="text-2xl font-semibold text-white">Integration Logs</h1>
          <p className="text-slate-400 mt-1">
            Monitor API calls and events
          </p>
        </div>
        <Button
          onClick={handleExport}
          variant="outline"
          className="bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800"
        >
          <Download className="w-4 h-4 mr-2" />
          Export CSV
        </Button>
      </motion.div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <Select value={dateRange} onValueChange={setDateRange}>
          <SelectTrigger className="w-40 bg-slate-900 border-slate-800 text-white">
            <SelectValue placeholder="Date range" />
          </SelectTrigger>
          <SelectContent className="bg-slate-900 border-slate-800">
            <SelectItem value="24h">Last 24 hours</SelectItem>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="custom">Custom range</SelectItem>
          </SelectContent>
        </Select>

        <Select value={integrationFilter} onValueChange={setIntegrationFilter}>
          <SelectTrigger className="w-44 bg-slate-900 border-slate-800 text-white">
            <SelectValue placeholder="Integration" />
          </SelectTrigger>
          <SelectContent className="bg-slate-900 border-slate-800">
            <SelectItem value="all">All Integrations</SelectItem>
            {integrations.map(int => (
              <SelectItem key={int} value={int}>{int}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36 bg-slate-900 border-slate-800 text-white">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent className="bg-slate-900 border-slate-800">
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="success">Success</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Logs Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-slate-800 hover:bg-transparent">
              <TableHead className="w-10"></TableHead>
              <TableHead className="text-slate-400 font-medium">Timestamp</TableHead>
              <TableHead className="text-slate-400 font-medium">Integration</TableHead>
              <TableHead className="text-slate-400 font-medium">Event</TableHead>
              <TableHead className="text-slate-400 font-medium">Status</TableHead>
              <TableHead className="text-slate-400 font-medium text-right">Response Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLogs.map((log) => (
              <>
                <TableRow
                  key={log.id}
                  className={cn(
                    "border-slate-800 cursor-pointer hover:bg-slate-800/50",
                    expandedRows.has(log.id) && "bg-slate-800/30"
                  )}
                  onClick={() => toggleRow(log.id)}
                >
                  <TableCell>
                    {expandedRows.has(log.id) ? (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-500" />
                    )}
                  </TableCell>
                  <TableCell className="text-slate-300 font-mono text-sm">
                    {format(log.timestamp, 'MMM d, HH:mm:ss')}
                  </TableCell>
                  <TableCell>
                    <span className="px-2 py-0.5 text-xs rounded-full bg-slate-800 text-white">
                      {log.integration}
                    </span>
                  </TableCell>
                  <TableCell className="text-slate-300 font-mono text-sm">
                    {log.event}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <StatusIcon status={log.status} />
                      <span
                        className={cn(
                          "text-sm capitalize",
                          log.status === 'success' && "text-emerald-400",
                          log.status === 'failed' && "text-red-400",
                          log.status === 'pending' && "text-amber-400"
                        )}
                      >
                        {log.status}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right text-slate-400 font-mono text-sm">
                    {log.responseTime > 0 ? `${log.responseTime}ms` : '—'}
                  </TableCell>
                </TableRow>
                {expandedRows.has(log.id) && log.details && (
                  <TableRow key={`${log.id}-details`} className="border-slate-800 bg-slate-950">
                    <TableCell colSpan={6} className="p-4">
                      <div className="space-y-4">
                        {log.details.request && (
                          <div>
                            <h4 className="text-xs font-medium text-slate-500 mb-2">REQUEST</h4>
                            <pre className="text-xs text-slate-300 bg-slate-900 p-3 rounded-lg overflow-x-auto">
                              {JSON.stringify(log.details.request, null, 2)}
                            </pre>
                          </div>
                        )}
                        {log.details.response && (
                          <div>
                            <h4 className="text-xs font-medium text-slate-500 mb-2">RESPONSE</h4>
                            <pre className="text-xs text-emerald-400 bg-slate-900 p-3 rounded-lg overflow-x-auto">
                              {JSON.stringify(log.details.response, null, 2)}
                            </pre>
                          </div>
                        )}
                        {log.details.error && (
                          <div>
                            <h4 className="text-xs font-medium text-slate-500 mb-2">ERROR</h4>
                            <pre className="text-xs text-red-400 bg-slate-900 p-3 rounded-lg">
                              {log.details.error}
                            </pre>
                          </div>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
