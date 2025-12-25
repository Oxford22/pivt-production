import { useState } from 'react';
import { Copy, Check, Info } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';

interface AddWebhookModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (webhook: Webhook) => void;
}

export interface Webhook {
  id: string;
  url: string;
  events: string[];
  status: 'active' | 'paused';
  secret: string;
  lastTriggered: Date | null;
  createdAt: Date;
}

const eventOptions = [
  { id: 'deal.created', label: 'deal.created', description: 'When a new deal is created' },
  { id: 'deal.updated', label: 'deal.updated', description: 'When a deal is modified' },
  { id: 'deal.closed', label: 'deal.closed', description: 'When a deal is closed' },
  { id: 'payment.initiated', label: 'payment.initiated', description: 'When a payment is started' },
  { id: 'payment.completed', label: 'payment.completed', description: 'When a payment succeeds' },
  { id: 'payment.failed', label: 'payment.failed', description: 'When a payment fails' },
  { id: 'kyc.submitted', label: 'kyc.submitted', description: 'When KYC is submitted' },
  { id: 'kyc.verified', label: 'kyc.verified', description: 'When KYC is approved' },
  { id: 'kyc.rejected', label: 'kyc.rejected', description: 'When KYC is rejected' },
  { id: 'document.uploaded', label: 'document.uploaded', description: 'When a document is uploaded' },
  { id: 'document.processed', label: 'document.processed', description: 'When AI extraction completes' },
  { id: 'recipient.created', label: 'recipient.created', description: 'When a recipient is added' },
];

export function AddWebhookModal({
  open,
  onOpenChange,
  onAdd,
}: AddWebhookModalProps) {
  const [url, setUrl] = useState('');
  const [events, setEvents] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  // Generate a webhook secret
  const secret = 'whsec_' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);

  const handleAdd = () => {
    if (!url.trim()) {
      toast.error('Please enter a webhook URL');
      return;
    }

    try {
      new URL(url);
    } catch {
      toast.error('Please enter a valid URL');
      return;
    }

    if (events.length === 0) {
      toast.error('Please select at least one event');
      return;
    }

    const newWebhook: Webhook = {
      id: Math.random().toString(36).slice(2),
      url: url,
      events: events,
      status: 'active',
      secret: secret,
      lastTriggered: null,
      createdAt: new Date(),
    };

    onAdd(newWebhook);
    toast.success('Webhook added successfully');
    handleClose();
  };

  const handleClose = () => {
    setUrl('');
    setEvents([]);
    onOpenChange(false);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleEvent = (id: string) => {
    setEvents(prev =>
      prev.includes(id)
        ? prev.filter(e => e !== id)
        : [...prev, id]
    );
  };

  const selectAll = () => {
    setEvents(eventOptions.map(e => e.id));
  };

  const selectNone = () => {
    setEvents([]);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Webhook Endpoint</DialogTitle>
          <DialogDescription className="text-slate-400">
            Configure a URL to receive event notifications.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Endpoint URL */}
          <div className="space-y-2">
            <Label className="text-slate-300">Endpoint URL</Label>
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://api.yourapp.com/webhooks/pivt"
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          {/* Signing Secret */}
          <div className="space-y-2">
            <Label className="text-slate-300">Signing Secret</Label>
            <div className="flex gap-2">
              <Input
                readOnly
                value={secret}
                className="bg-slate-800 border-slate-700 text-slate-400 font-mono text-sm"
              />
              <Button
                variant="outline"
                size="icon"
                onClick={handleCopy}
                className="bg-slate-800 border-slate-700 hover:bg-slate-700 flex-shrink-0"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <Info className="w-3 h-3" />
              Use this to verify webhook signatures
            </p>
          </div>

          {/* Events */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-slate-300">Events to subscribe</Label>
              <div className="flex gap-2">
                <button
                  onClick={selectAll}
                  className="text-xs text-indigo-400 hover:text-indigo-300"
                >
                  Select all
                </button>
                <span className="text-slate-600">|</span>
                <button
                  onClick={selectNone}
                  className="text-xs text-slate-500 hover:text-slate-400"
                >
                  Clear
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto">
              {eventOptions.map((option) => (
                <label
                  key={option.id}
                  className="flex items-start gap-2 p-2 rounded-lg bg-slate-800/50 border border-slate-700 cursor-pointer hover:bg-slate-800 transition-colors"
                >
                  <Checkbox
                    checked={events.includes(option.id)}
                    onCheckedChange={() => toggleEvent(option.id)}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="text-xs font-mono text-white">{option.label}</div>
                    <div className="text-xs text-slate-500 hidden lg:block">{option.description}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={handleClose}
              className="flex-1 bg-slate-800 border-slate-700 text-white hover:bg-slate-700"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAdd}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              Add Webhook
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
