/**
 * Permission-based access control hook
 * Uses roles from user_roles table to determine access
 */

import { useUserRole } from './useUserRole';
import { useAuth } from './useAuth';

type Permission = 
  | 'deals.create'
  | 'deals.read'
  | 'deals.update'
  | 'deals.delete'
  | 'parties.create'
  | 'parties.read'
  | 'parties.update'
  | 'parties.delete'
  | 'documents.create'
  | 'documents.read'
  | 'documents.update'
  | 'documents.delete'
  | 'cap_table.create'
  | 'cap_table.read'
  | 'cap_table.update'
  | 'cap_table.delete'
  | 'payments.create'
  | 'payments.read'
  | 'payments.update'
  | 'payments.approve'
  | 'payments.initiate'
  | 'bank_accounts.create'
  | 'bank_accounts.read'
  | 'bank_accounts.update'
  | 'bank_accounts.verify'
  | 'waterfall.calculate'
  | 'waterfall.approve'
  | 'users.manage'
  | 'roles.manage'
  | 'integrations.manage'
  | 'audit.read'
  | 'settings.manage';

// Permission matrix by role
const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  deal_admin: [
    // Full access
    'deals.create', 'deals.read', 'deals.update', 'deals.delete',
    'parties.create', 'parties.read', 'parties.update', 'parties.delete',
    'documents.create', 'documents.read', 'documents.update', 'documents.delete',
    'cap_table.create', 'cap_table.read', 'cap_table.update', 'cap_table.delete',
    'payments.create', 'payments.read', 'payments.update', 'payments.approve', 'payments.initiate',
    'bank_accounts.create', 'bank_accounts.read', 'bank_accounts.update', 'bank_accounts.verify',
    'waterfall.calculate', 'waterfall.approve',
    'users.manage', 'roles.manage', 'integrations.manage',
    'audit.read', 'settings.manage',
  ],
  
  legal_buyer: [
    // Deal and document management, read-only cap table
    'deals.read', 'deals.update',
    'parties.read', 'parties.update',
    'documents.create', 'documents.read', 'documents.update',
    'cap_table.read',
    'payments.read',
    'bank_accounts.read',
    'waterfall.calculate',
    'audit.read',
  ],
  
  legal_seller: [
    // Deal and document management, read-only cap table
    'deals.read', 'deals.update',
    'parties.read', 'parties.update',
    'documents.create', 'documents.read', 'documents.update',
    'cap_table.read',
    'payments.read',
    'bank_accounts.read',
    'waterfall.calculate',
    'audit.read',
  ],
  
  finance: [
    // Payment and bank account management
    'deals.read',
    'parties.read',
    'documents.read',
    'cap_table.read',
    'payments.create', 'payments.read', 'payments.update', 'payments.initiate',
    'bank_accounts.create', 'bank_accounts.read', 'bank_accounts.update', 'bank_accounts.verify',
    'waterfall.calculate',
    'audit.read',
  ],
  
  compliance: [
    // KYC and verification focused
    'deals.read',
    'parties.read', 'parties.update',
    'documents.read', 'documents.update',
    'cap_table.read',
    'payments.read',
    'bank_accounts.read', 'bank_accounts.verify',
    'audit.read',
  ],
  
  recipient: [
    // Limited read access to own data
    'deals.read',
    'parties.read',
    'documents.read',
    'payments.read',
    'bank_accounts.read',
  ],
};

export function usePermissions(dealId?: string) {
  const { user } = useAuth();
  const { roles, loading, getDealRole } = useUserRole(user?.id);

  // Get all permissions for the user
  const getUserPermissions = (): Permission[] => {
    const allPermissions = new Set<Permission>();
    
    roles.forEach((role) => {
      const rolePermissions = ROLE_PERMISSIONS[role.role] || [];
      rolePermissions.forEach((p) => allPermissions.add(p));
    });
    
    return Array.from(allPermissions);
  };

  // Check if user has a specific permission
  const hasPermission = (permission: Permission): boolean => {
    if (loading) return false;
    
    // Check deal-specific role if dealId provided
    if (dealId) {
      const dealRole = getDealRole(dealId);
      if (dealRole) {
        const rolePermissions = ROLE_PERMISSIONS[dealRole] || [];
        return rolePermissions.includes(permission);
      }
    }
    
    // Check global roles
    return getUserPermissions().includes(permission);
  };

  // Check if user has any of the specified permissions
  const hasAnyPermission = (permissions: Permission[]): boolean => {
    return permissions.some((p) => hasPermission(p));
  };

  // Check if user has all of the specified permissions
  const hasAllPermissions = (permissions: Permission[]): boolean => {
    return permissions.every((p) => hasPermission(p));
  };

  // Get permission status with reason
  const checkPermission = (permission: Permission): { 
    allowed: boolean; 
    reason?: string;
  } => {
    if (loading) {
      return { allowed: false, reason: 'Loading permissions...' };
    }
    
    if (!user) {
      return { allowed: false, reason: 'Not authenticated' };
    }
    
    if (roles.length === 0) {
      return { allowed: false, reason: 'No roles assigned' };
    }
    
    if (!hasPermission(permission)) {
      return { allowed: false, reason: 'Insufficient permissions' };
    }
    
    return { allowed: true };
  };

  // Require re-authentication for sensitive actions
  const requireReauth = (permission: Permission): boolean => {
    const sensitivePermissions: Permission[] = [
      'payments.initiate',
      'payments.approve',
      'integrations.manage',
      'users.manage',
      'roles.manage',
    ];
    return sensitivePermissions.includes(permission);
  };

  return {
    loading,
    permissions: getUserPermissions(),
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    checkPermission,
    requireReauth,
    // Convenience shortcuts
    canCreateDeal: hasPermission('deals.create'),
    canEditDeal: hasPermission('deals.update'),
    canDeleteDeal: hasPermission('deals.delete'),
    canManagePayments: hasAnyPermission(['payments.create', 'payments.update']),
    canInitiatePayments: hasPermission('payments.initiate'),
    canApprovePayments: hasPermission('payments.approve'),
    canManageUsers: hasPermission('users.manage'),
    canViewAudit: hasPermission('audit.read'),
    isAdmin: roles.some((r) => r.role === 'deal_admin'),
  };
}
