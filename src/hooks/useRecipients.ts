import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Recipient {
  id: string;
  deal_id: string;
  full_name: string;
  email: string;
  recipient_type: string | null;
  shareholder_type: string | null;
  shares: number | null;
  share_class: string | null;
  ownership_percentage: number | null;
  gross_amount: number | null;
  net_amount: number | null;
  tax_withheld: number | null;
  percentage: number | null;
  kyc_status: string;
  bank_validated: boolean | null;
  verification_status: string | null;
  created_at: string;
  updated_at: string;
}

export function useRecipients(dealId: string | null | undefined) {
  return useQuery({
    queryKey: ["recipients", dealId],
    queryFn: async () => {
      if (!dealId) return [];

      const { data, error } = await supabase
        .from("recipients")
        .select("*")
        .eq("deal_id", dealId)
        .order("gross_amount", { ascending: false });

      if (error) {
        console.error("Failed to fetch recipients:", error);
        throw error;
      }

      return data as Recipient[];
    },
    enabled: !!dealId,
  });
}

export function useRecipientStats(dealId: string | null | undefined) {
  const { data: recipients, ...rest } = useRecipients(dealId);

  const stats = {
    total: recipients?.length || 0,
    kycComplete: recipients?.filter(r => r.kyc_status === "approved").length || 0,
    kycPending: recipients?.filter(r => r.kyc_status === "pending" || r.kyc_status === "not_started").length || 0,
    bankValidated: recipients?.filter(r => r.bank_validated).length || 0,
    totalGrossAmount: recipients?.reduce((sum, r) => sum + (r.gross_amount || 0), 0) || 0,
    totalNetAmount: recipients?.reduce((sum, r) => sum + (r.net_amount || 0), 0) || 0,
  };

  return { recipients, stats, ...rest };
}
