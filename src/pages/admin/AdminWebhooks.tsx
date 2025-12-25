import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Play, Pause, Trash2, Edit2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AddWebhookModal, Webhook } from '@/components/admin/AddWebhookModal';
import { toast } from 'sonner';
import { format } from 'date-fns';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

// Initial mock webhooks
const initialWebhooks: Webhook[] = [
  {
    id: '1',
    url: 'https://api.acme.com/webhooks/pivt',
    events: ['deal.created', 'deal.updated', 'payment.completed'],
    status: 'active',
    secret: 'whsec_abc123def456',
    lastTriggered: new Date('2024-12-15T14:23:00'),
    createdAt: new Date('2024-12-01'),
  },
  {
    id: '2',
    url: 'https://hooks.slack.com/services/T00000000/B00000000/XXXX',
    events: ['payment.initiated', 'payment.failed'],
    status: 'active',
    secret: 'whsec_xyz789abc012',
    lastTriggered: new Date('2024-12-14T09:15:00'),
    createdAt: new Date('2024-11-15'),
  },
];

export default function AdminWebhooks() {
  const [webhooks, setWebhooks] = useState<Webhook[]>(initialWebhooks);
  const [addModal, setAddModal] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; webhook: Webhook | null }>({
    open: false,
    webhook: null,
  });

  const handleAdd = (webhook: Webhook) => {
    setWebhooks(prev => [...prev, webhook]);
  };

  const handleDelete = () => {
    if (deleteDialog.webhook) {
      setWebhooks(prev => prev.filter(w => w.id !== deleteDialog.webhook!.id));
      toast.success('Webhook deleted');
      setDeleteDialog({ open: false, webhook: null });
    }
  };

  const toggleStatus = (webhookId: string) => {
    setWebhooks(prev =>
      prev.map(w =>
        w.id === webhookId
          ? { ...w, status: w.status === 'active' ? 'paused' : 'active' }
          : w
      )
    );
    const webhook = webhooks.find(w => w.id === webhookId);
    const newStatus = webhook?.status === 'active' ? 'paused' : 'active';
    toast.success(`Webhook ${newStatus}`);
  };

  const testWebhook = (webhook: Webhook) => {
    toast.info(`Sending test event to ${webhook.url}...`);
    setTimeout(() => {
      toast.success('Test event sent successfully');
    }, 1500);
  };

  return (
    <div className="p-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-8"
      >
        <div>
          <h1 className="text-2xl font-semibold text-white">Webhooks</h1>
          <p className="text-slate-400 mt-1">
            Receive real-time event notifications
          </p>
        </div>
        <Button
          onClick={() => setAddModal(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Webhook
        </Button>
      </motion.div>

      {/* Webhooks Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-slate-800 hover:bg-transparent">
              <TableHead className="text-slate-400 font-medium">Endpoint URL</TableHead>
              <TableHead className="text-slate-400 font-medium">Events</TableHead>
              <TableHead className="text-slate-400 font-medium">Status</TableHead>
              <TableHead className="text-slate-400 font-medium">Last Triggered</TableHead>
              <TableHead className="text-slate-400 font-medium text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {webhooks.map((webhook) => (
              <TableRow key={webhook.id} className="border-slate-800">
                <TableCell>
                  <code className="text-sm text-white font-mono break-all">
                    {webhook.url}
                  </code>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1 max-w-xs">
                    {webhook.events.slice(0, 3).map(event => (
                      <span
                        key={event}
                        className="px-2 py-0.5 text-xs rounded-full bg-slate-800 text-slate-300 font-mono"
                      >
                        {event}
                      </span>
                    ))}
                    {webhook.events.length > 3 && (
                      <span className="px-2 py-0.5 text-xs rounded-full bg-slate-800 text-slate-500">
                        +{webhook.events.length - 3} more
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 px-2 py-0.5 text-xs rounded-full",
                      webhook.status === 'active'
                        ? "bg-emerald-500/20 text-emerald-400"
                        : "bg-slate-700 text-slate-400"
                    )}
                  >
                    <span
                      className={cn(
                        "w-1.5 h-1.5 rounded-full",
                        webhook.status === 'active' ? "bg-emerald-400" : "bg-slate-500"
                      )}
                    />
                    {webhook.status === 'active' ? 'Active' : 'Paused'}
                  </span>
                </TableCell>
                <TableCell className="text-slate-400">
                  {webhook.lastTriggered
                    ? format(webhook.lastTriggered, 'MMM d, h:mm a')
                    : 'Never'}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => testWebhook(webhook)}
                      className="text-slate-400 hover:text-white"
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleStatus(webhook.id)}
                      className="text-slate-400 hover:text-white"
                    >
                      {webhook.status === 'active' ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-slate-400 hover:text-white"
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteDialog({ open: true, webhook })}
                      className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Add Modal */}
      <AddWebhookModal
        open={addModal}
        onOpenChange={setAddModal}
        onAdd={handleAdd}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
        <AlertDialogContent className="bg-slate-900 border-slate-800">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Delete Webhook</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400">
              Are you sure you want to delete this webhook endpoint? You will no longer receive event notifications at this URL.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-slate-800 border-slate-700 text-white hover:bg-slate-700">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
