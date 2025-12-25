import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { 
  Users, 
  UserPlus, 
  Mail, 
  Trash2, 
  Send,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building2
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface UBO {
  id?: string;
  name: string;
  email: string;
  ownershipPercentage: number;
  status: 'pending' | 'invited' | 'verified' | 'failed';
  invitedAt?: string;
  verifiedAt?: string;
}

interface UBOCollectorProps {
  entityRecipientId: string;
  entityName: string;
  threshold: number; // 10% for Passive NFFE, 25% for others
  existingUBOs?: UBO[];
  onComplete: (ubos: UBO[]) => void;
  onCancel: () => void;
}

export const UBOCollector: React.FC<UBOCollectorProps> = ({
  entityRecipientId,
  entityName,
  threshold,
  existingUBOs = [],
  onComplete,
  onCancel
}) => {
  const [ubos, setUbos] = useState<UBO[]>(existingUBOs);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newUBO, setNewUBO] = useState<Omit<UBO, 'status'>>({
    name: '',
    email: '',
    ownershipPercentage: 0
  });

  const totalOwnership = ubos.reduce((sum, ubo) => sum + ubo.ownershipPercentage, 0);
  const hasValidUBOs = ubos.length > 0 && ubos.every(ubo => 
    ubo.name && ubo.email && ubo.ownershipPercentage >= threshold
  );

  const addUBO = () => {
    if (!newUBO.name || !newUBO.email) {
      toast.error('Name and email are required');
      return;
    }
    
    if (newUBO.ownershipPercentage < threshold) {
      toast.error(`Ownership must be at least ${threshold}%`);
      return;
    }

    if (totalOwnership + newUBO.ownershipPercentage > 100) {
      toast.error('Total ownership cannot exceed 100%');
      return;
    }

    // Check for duplicate email
    if (ubos.some(ubo => ubo.email.toLowerCase() === newUBO.email.toLowerCase())) {
      toast.error('This email is already added');
      return;
    }

    setUbos(prev => [...prev, { ...newUBO, status: 'pending' }]);
    setNewUBO({ name: '', email: '', ownershipPercentage: 0 });
  };

  const removeUBO = (index: number) => {
    setUbos(prev => prev.filter((_, i) => i !== index));
  };

  const sendInvite = async (index: number) => {
    const ubo = ubos[index];
    
    try {
      const { data, error } = await supabase.functions.invoke('tax-form-wizard', {
        body: {
          action: 'store_ubo',
          data: {
            entity_recipient_id: entityRecipientId,
            ubo_data: {
              name: ubo.name,
              email: ubo.email,
              ownership_percentage: ubo.ownershipPercentage
            }
          }
        }
      });

      if (error) throw error;

      // Update local state
      setUbos(prev => prev.map((u, i) => 
        i === index ? { ...u, id: data.ubo_id, status: 'invited', invitedAt: new Date().toISOString() } : u
      ));

      toast.success(`Verification invite sent to ${ubo.email}`);
    } catch (error) {
      console.error('Failed to send invite:', error);
      toast.error('Failed to send verification invite');
    }
  };

  const sendAllInvites = async () => {
    setIsSubmitting(true);
    
    const pendingUBOs = ubos.filter(ubo => ubo.status === 'pending');
    
    for (let i = 0; i < ubos.length; i++) {
      if (ubos[i].status === 'pending') {
        await sendInvite(i);
      }
    }
    
    setIsSubmitting(false);
    
    if (pendingUBOs.length > 0) {
      toast.success(`${pendingUBOs.length} verification invite(s) sent`);
    }
  };

  const handleComplete = () => {
    onComplete(ubos);
  };

  const getStatusBadge = (status: UBO['status']) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="text-muted-foreground"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
      case 'invited':
        return <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30"><Mail className="h-3 w-3 mr-1" />Invited</Badge>;
      case 'verified':
        return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30"><CheckCircle2 className="h-3 w-3 mr-1" />Verified</Badge>;
      case 'failed':
        return <Badge className="bg-red-500/20 text-red-400 border-red-500/30"><AlertTriangle className="h-3 w-3 mr-1" />Failed</Badge>;
    }
  };

  return (
    <Card className="glass-card-ive w-full max-w-2xl mx-auto">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/20">
            <Building2 className="h-5 w-5 text-primary" />
          </div>
          <div>
            <CardTitle>Ultimate Beneficial Owners</CardTitle>
            <CardDescription>
              Disclose U.S. persons owning ≥{threshold}% of {entityName}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <Alert>
          <Users className="h-4 w-4" />
          <AlertTitle>FATCA Compliance Requirement</AlertTitle>
          <AlertDescription>
            As a Passive NFFE, you must disclose all Substantial U.S. Owners. Each owner 
            will receive an email to complete identity verification separately.
          </AlertDescription>
        </Alert>

        {/* Ownership Summary */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
          <span className="text-sm text-muted-foreground">Total U.S. Ownership Disclosed:</span>
          <span className={`font-mono text-lg ${totalOwnership > 100 ? 'text-destructive' : ''}`}>
            {totalOwnership}%
          </span>
        </div>

        {/* UBO List */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Disclosed Owners ({ubos.length})</Label>
          
          {ubos.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6 border border-dashed rounded-lg">
              No U.S. owners added yet. Add owners below or certify none exist.
            </p>
          ) : (
            <div className="space-y-2">
              {ubos.map((ubo, index) => (
                <div 
                  key={index} 
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{ubo.name}</span>
                      {getStatusBadge(ubo.status)}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                      <span>{ubo.email}</span>
                      <span className="font-mono">{ubo.ownershipPercentage}%</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {ubo.status === 'pending' && (
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => sendInvite(index)}
                      >
                        <Send className="h-4 w-4" />
                      </Button>
                    )}
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => removeUBO(index)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add New UBO Form */}
        <div className="space-y-3 p-4 rounded-lg border border-dashed">
          <Label className="text-sm font-medium">Add New Owner</Label>
          
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs text-muted-foreground">Full Legal Name</Label>
              <Input 
                value={newUBO.name}
                onChange={(e) => setNewUBO(prev => ({ ...prev, name: e.target.value }))}
                placeholder="John Doe"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Email Address</Label>
              <Input 
                type="email"
                value={newUBO.email}
                onChange={(e) => setNewUBO(prev => ({ ...prev, email: e.target.value }))}
                placeholder="john@example.com"
              />
            </div>
          </div>
          
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <Label className="text-xs text-muted-foreground">Ownership Percentage</Label>
              <div className="flex items-center gap-2">
                <Input 
                  type="number"
                  min={threshold}
                  max={100 - totalOwnership}
                  value={newUBO.ownershipPercentage || ''}
                  onChange={(e) => setNewUBO(prev => ({ ...prev, ownershipPercentage: parseInt(e.target.value) || 0 }))}
                  className="w-24"
                />
                <span className="text-muted-foreground">%</span>
              </div>
            </div>
            <Button onClick={addUBO} variant="outline">
              <UserPlus className="h-4 w-4 mr-2" />
              Add Owner
            </Button>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-between pt-4 border-t">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          
          <div className="flex gap-2">
            {ubos.some(ubo => ubo.status === 'pending') && (
              <Button 
                variant="outline" 
                onClick={sendAllInvites}
                disabled={isSubmitting}
              >
                <Send className="h-4 w-4 mr-2" />
                Send All Invites
              </Button>
            )}
            
            <Button 
              onClick={handleComplete}
              disabled={!hasValidUBOs && ubos.length > 0}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              {ubos.length === 0 ? 'Certify No U.S. Owners' : 'Complete Disclosure'}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
