import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Eye, EyeOff, Trash2, Copy, Check, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { GenerateAPIKeyModal, APIKey } from '@/components/admin/GenerateAPIKeyModal';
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

// Initial mock keys
const initialKeys: APIKey[] = [
  {
    id: '1',
    name: 'Production API Key',
    key: 'pivt_live_sk_1234567890abcdef1234567890abcdef',
    permissions: ['read', 'write'],
    createdAt: new Date('2024-12-10'),
    lastUsed: new Date('2024-12-15T12:30:00'),
  },
  {
    id: '2',
    name: 'Development Key',
    key: 'pivt_test_sk_abcdef1234567890abcdef1234567890',
    permissions: ['read'],
    createdAt: new Date('2024-11-28'),
    lastUsed: null,
  },
];

export default function AdminAPIKeys() {
  const [keys, setKeys] = useState<APIKey[]>(initialKeys);
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [generateModal, setGenerateModal] = useState(false);
  const [revokeDialog, setRevokeDialog] = useState<{ open: boolean; key: APIKey | null }>({
    open: false,
    key: null,
  });

  const toggleShowKey = (keyId: string) => {
    setShowKeys(prev => ({ ...prev, [keyId]: !prev[keyId] }));
  };

  const copyKey = (key: string, keyId: string) => {
    navigator.clipboard.writeText(key);
    setCopiedKey(keyId);
    setTimeout(() => setCopiedKey(null), 2000);
    toast.success('API key copied to clipboard');
  };

  const maskKey = (key: string) => {
    const prefix = key.slice(0, 12);
    const suffix = key.slice(-4);
    return `${prefix}${'•'.repeat(20)}${suffix}`;
  };

  const handleGenerate = (newKey: APIKey) => {
    setKeys(prev => [...prev, newKey]);
  };

  const handleRevoke = () => {
    if (revokeDialog.key) {
      setKeys(prev => prev.filter(k => k.id !== revokeDialog.key!.id));
      toast.success('API key revoked');
      setRevokeDialog({ open: false, key: null });
    }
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
          <h1 className="text-2xl font-semibold text-white">API Keys</h1>
          <p className="text-slate-400 mt-1">
            Manage API keys for programmatic access
          </p>
        </div>
        <Button 
          onClick={() => setGenerateModal(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Generate New Key
        </Button>
      </motion.div>

      {/* Security Notice */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 mb-6">
        <Shield className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm text-amber-200 font-medium">Keep your API keys secure</p>
          <p className="text-xs text-amber-200/70 mt-1">
            Never share your API keys in publicly accessible areas such as GitHub, client-side code, or public documents.
          </p>
        </div>
      </div>

      {/* Keys Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-slate-800 hover:bg-transparent">
              <TableHead className="text-slate-400 font-medium">Key Name</TableHead>
              <TableHead className="text-slate-400 font-medium">API Key</TableHead>
              <TableHead className="text-slate-400 font-medium">Created</TableHead>
              <TableHead className="text-slate-400 font-medium">Last Used</TableHead>
              <TableHead className="text-slate-400 font-medium">Permissions</TableHead>
              <TableHead className="text-slate-400 font-medium text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {keys.map((key) => (
              <TableRow key={key.id} className="border-slate-800">
                <TableCell className="text-white font-medium">{key.name}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <code className="text-sm text-slate-400 font-mono">
                      {showKeys[key.id] ? key.key : maskKey(key.key)}
                    </code>
                    <button
                      onClick={() => toggleShowKey(key.id)}
                      className="text-slate-500 hover:text-white transition-colors"
                    >
                      {showKeys[key.id] ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => copyKey(key.key, key.id)}
                      className="text-slate-500 hover:text-white transition-colors"
                    >
                      {copiedKey === key.id ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </TableCell>
                <TableCell className="text-slate-400">
                  {format(key.createdAt, 'MMM d, yyyy')}
                </TableCell>
                <TableCell className="text-slate-400">
                  {key.lastUsed ? format(key.lastUsed, 'MMM d, h:mm a') : 'Never'}
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    {key.permissions.map(p => (
                      <span
                        key={p}
                        className="px-2 py-0.5 text-xs rounded-full bg-slate-800 text-slate-300 capitalize"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setRevokeDialog({ open: true, key })}
                    className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-4 h-4 mr-1" />
                    Revoke
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Generate Modal */}
      <GenerateAPIKeyModal
        open={generateModal}
        onOpenChange={setGenerateModal}
        onGenerate={handleGenerate}
      />

      {/* Revoke Confirmation Dialog */}
      <AlertDialog open={revokeDialog.open} onOpenChange={(open) => setRevokeDialog({ ...revokeDialog, open })}>
        <AlertDialogContent className="bg-slate-900 border-slate-800">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Revoke API Key</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400">
              Are you sure you want to revoke "{revokeDialog.key?.name}"? This action cannot be undone and any applications using this key will stop working.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-slate-800 border-slate-700 text-white hover:bg-slate-700">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRevoke}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Revoke Key
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
