import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface WithholdingDetermination {
  id: string;
  deal_id: string;
  recipient_id: string;
  withholding_type: string;
  applies: boolean;
  rate?: number;
  amount?: number;
  determination_reason?: string;
  w8_form_type?: string;
  treaty_country?: string;
  usrphc_determination?: boolean;
}

interface WithholdingCalculation {
  grossAmount: number;
  withholding: {
    federal: number;
    state: number;
    firpta: number;
    total: number;
  };
  netAmount: number;
  effectiveRate: string;
}

export function useTaxWithholding(dealId?: string) {
  const [loading, setLoading] = useState(false);
  const [determinations, setDeterminations] = useState<WithholdingDetermination[]>([]);
  const { toast } = useToast();

  const determineFIRPTA = async (recipientId: string, assetData: {
    usrpi_value: number;
    total_assets: number;
  }) => {
    if (!dealId) return null;
    
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('tax-withholding-engine', {
        body: { 
          action: 'determine_firpta', 
          dealId, 
          recipientId,
          assetData
        }
      });

      if (error) throw error;

      if (data.isUSRPHC) {
        toast({
          title: 'FIRPTA Applies',
          description: `15% withholding required - target is a USRPHC`,
          variant: 'default'
        });
      }

      return data;
    } catch (error) {
      toast({
        title: 'Determination Failed',
        description: error instanceof Error ? error.message : 'Failed to determine FIRPTA status',
        variant: 'destructive'
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const validateW8Form = async (recipientId: string, formData: {
    beneficial_owner_name: string;
    country_of_citizenship: string;
    permanent_address: string;
    claims_treaty_benefits?: boolean;
    treaty_country?: string;
    form_type?: string;
  }) => {
    if (!dealId) return null;
    
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('tax-withholding-engine', {
        body: { 
          action: 'validate_w8', 
          dealId, 
          recipientId,
          formData
        }
      });

      if (error) throw error;

      if (!data.valid) {
        toast({
          title: 'Validation Failed',
          description: data.errors.join(', '),
          variant: 'destructive'
        });
      } else if (data.treatyBenefits) {
        toast({
          title: 'Treaty Rate Applied',
          description: `${(data.appliedRate * 100).toFixed(0)}% withholding rate based on treaty`
        });
      }

      return data;
    } catch (error) {
      toast({
        title: 'Validation Failed',
        description: error instanceof Error ? error.message : 'Failed to validate W-8 form',
        variant: 'destructive'
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const calculateWithholding = async (recipientId: string, grossAmount: number, state?: string): Promise<WithholdingCalculation | null> => {
    if (!dealId) return null;
    
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('tax-withholding-engine', {
        body: { 
          action: 'calculate_withholding', 
          dealId, 
          recipientId,
          grossAmount,
          state
        }
      });

      if (error) throw error;
      return data;
    } catch (error) {
      toast({
        title: 'Calculation Failed',
        description: error instanceof Error ? error.message : 'Failed to calculate withholding',
        variant: 'destructive'
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const getRecipientWithholding = async (recipientId: string) => {
    if (!dealId) return [];
    
    try {
      const { data, error } = await supabase.functions.invoke('tax-withholding-engine', {
        body: { 
          action: 'get_recipient_withholding', 
          dealId, 
          recipientId
        }
      });

      if (error) throw error;
      
      setDeterminations(data.determinations || []);
      return data.determinations;
    } catch (error) {
      console.error('Error fetching withholding:', error);
      return [];
    }
  };

  return {
    loading,
    determinations,
    determineFIRPTA,
    validateW8Form,
    calculateWithholding,
    getRecipientWithholding
  };
}
