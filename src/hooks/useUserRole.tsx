import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type AppRole = 'deal_admin' | 'legal_buyer' | 'legal_seller' | 'finance' | 'compliance' | 'recipient';

interface UserRole {
  id: string;
  role: AppRole;
  deal_id: string | null;
}

export function useUserRole(userId?: string) {
  const [roles, setRoles] = useState<UserRole[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setRoles([]);
      setLoading(false);
      return;
    }

    const fetchRoles = async () => {
      const { data, error } = await supabase
        .from('user_roles')
        .select('id, role, deal_id')
        .eq('user_id', userId);

      if (!error && data) {
        setRoles(data);
      }
      setLoading(false);
    };

    fetchRoles();
  }, [userId]);

  const hasRole = (role: AppRole): boolean => {
    return roles.some(r => r.role === role);
  };

  const hasAnyRole = (rolesToCheck: AppRole[]): boolean => {
    return roles.some(r => rolesToCheck.includes(r.role));
  };

  const getDealRole = (dealId: string): AppRole | null => {
    const role = roles.find(r => r.deal_id === dealId);
    return role ? role.role : null;
  };

  return {
    roles,
    loading,
    hasRole,
    hasAnyRole,
    getDealRole,
    isDealAdmin: hasRole('deal_admin'),
    isCompliance: hasRole('compliance'),
    isFinance: hasRole('finance'),
    isLegal: hasAnyRole(['legal_buyer', 'legal_seller']),
  };
}
