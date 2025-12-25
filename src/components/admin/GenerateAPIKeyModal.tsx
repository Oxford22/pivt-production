import { useState } from 'react';
import { Copy, Check, AlertTriangle } from 'lucide-react';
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

interface GenerateAPIKeyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGenerate: (key: APIKey) => void;
}

export interface APIKey {
  id: string;
  name: string;
  key: string;
  permissions: string[];
  createdAt: Date;
  lastUsed: Date | null;
}

const permissionOptions = [
  { id: 'read', label: 'Read', description: 'View data and resources' },
  { id: 'write', label: 'Write', description: 'Create and update resources' },
  { id: 'delete', label: 'Delete', description: 'Remove resources' },
  { id: 'admin', label: 'Admin', description: 'Full administrative access' },
];

export function GenerateAPIKeyModal({
  open,
  onOpenChange,
  onGenerate,
}: GenerateAPIKeyModalProps) {
  const [keyName, setKeyName] = useState('');
  const [permissions, setPermissions] = useState<string[]>(['read']);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = () => {
    if (!keyName.trim()) {
      toast.error('Please enter a key name');
      return;
    }

    if (permissions.length === 0) {
      toast.error('Please select at least one permission');
      return;
    }

    // Generate a mock API key
    const prefix = permissions.includes('admin') ? 'pivt_admin_' : 'pivt_live_';
    const key = prefix + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    setGeneratedKey(key);

    const newKey: APIKey = {
      id: Math.random().toString(36).slice(2),
      name: keyName,
      key: key,
      permissions: permissions,
      createdAt: new Date(),
      lastUsed: null,
    };

    onGenerate(newKey);
  };

  const handleCopy = () => {
    if (generatedKey) {
      navigator.clipboard.writeText(generatedKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success('API key copied to clipboard');
    }
  };

  const handleClose = () => {
    setKeyName('');
    setPermissions(['read']);
    setGeneratedKey(null);
    onOpenChange(false);
  };

  const togglePermission = (id: string) => {
    setPermissions(prev =>
      prev.includes(id)
        ? prev.filter(p => p !== id)
        : [...prev, id]
    );
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-md">
        <DialogHeader>
          <DialogTitle>Generate New API Key</DialogTitle>
          <DialogDescription className="text-slate-400">
            Create a new API key with specific permissions.
          </DialogDescription>
        </DialogHeader>

        {!generatedKey ? (
          <div className="space-y-6 py-4">
            {/* Key Name */}
            <div className="space-y-2">
              <Label className="text-slate-300">Key Name</Label>
              <Input
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                placeholder="e.g., Production API Key"
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>

            {/* Permissions */}
            <div className="space-y-3">
              <Label className="text-slate-300">Permissions</Label>
              <div className="space-y-2">
                {permissionOptions.map((option) => (
                  <label
                    key={option.id}
                    className="flex items-start gap-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700 cursor-pointer hover:bg-slate-800 transition-colors"
                  >
                    <Checkbox
                      checked={permissions.includes(option.id)}
                      onCheckedChange={() => togglePermission(option.id)}
                      className="mt-0.5"
                    />
                    <div>
                      <div className="text-sm font-medium text-white">{option.label}</div>
                      <div className="text-xs text-slate-500">{option.description}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <Button
              onClick={handleGenerate}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              Generate Key
            </Button>
          </div>
        ) : (
          <div className="space-y-6 py-4">
            {/* Warning */}
            <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-amber-200 font-medium">Save this key now!</p>
                <p className="text-xs text-amber-200/70 mt-1">
                  This is the only time you'll see this key. Copy it and store it securely.
                </p>
              </div>
            </div>

            {/* Generated Key */}
            <div className="space-y-2">
              <Label className="text-slate-300">Your API Key</Label>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={generatedKey}
                  className="bg-slate-800 border-slate-700 text-emerald-400 font-mono text-sm"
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
            </div>

            <Button
              onClick={handleClose}
              className="w-full bg-slate-800 hover:bg-slate-700 text-white"
            >
              Done
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
