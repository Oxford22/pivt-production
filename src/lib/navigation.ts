import {
  LayoutDashboard,
  Briefcase,
  FileCheck,
  Send,
  Sparkles,
  Calculator,
  Shield,
  PieChart,
  Phone,
  Wallet,
  Users,
  CreditCard,
  Settings,
  Plug,
  Lock,
  History,
  Database,
  LucideIcon,
  BarChart3,
  MessageSquare,
  Bot,
  Droplets,
  Building2,
  TrendingUp,
  FileSpreadsheet,
  AlertTriangle,
  Upload,
  FolderCog,
} from 'lucide-react';

export type AppMode = 'manda' | 'credit' | 'treasury' | 'admin';

export interface NavigationItem {
  label: string;
  icon: LucideIcon;
  path: string;
  badge?: string;
}

export const navigationByMode: Record<AppMode, NavigationItem[]> = {
  manda: [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/' },
    { label: 'Active Deals', icon: Briefcase, path: '/deals' },
    { label: 'Deal Management', icon: FolderCog, path: '/deal-management' },
    { label: 'Document Verification', icon: FileCheck, path: '/new-deal' },
    { label: 'KYC Portal', icon: Shield, path: '/kyc' },
    { label: 'Waterfall', icon: Calculator, path: '/waterfall' },
    { label: 'Disbursements', icon: Send, path: '/payments' },
    { label: 'Payment Analytics', icon: BarChart3, path: '/payment-analytics' },
    { label: 'Messages', icon: MessageSquare, path: '/messages' },
    { label: 'Liquidity', icon: Droplets, path: '/liquidity' },
    { label: 'Audit', icon: History, path: '/audit' },
    { label: 'Agents', icon: Bot, path: '/agents' },
    { label: 'NEWTON AI', icon: Sparkles, path: '/newton' },
  ],
  credit: [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/credit/dashboard' },
    { label: 'Facilities', icon: Building2, path: '/credit/facilities' },
    { label: 'Covenant Monitoring', icon: AlertTriangle, path: '/credit/covenants' },
    { label: 'Analytics', icon: TrendingUp, path: '/credit/analytics' },
    { label: 'Deal Management', icon: FolderCog, path: '/credit/deal-management' },
    { label: 'Import Data', icon: Upload, path: '/credit/import' },
  ],
  treasury: [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/treasury/dashboard' },
    { label: 'Fund Overview', icon: PieChart, path: '/portfolio' },
    { label: 'Capital Calls', icon: Phone, path: '/operations/treasury/calls' },
    { label: 'Distributions', icon: Wallet, path: '/operations/treasury/distributions' },
    { label: 'LP Portal', icon: Users, path: '/treasury/lp-portal' },
    { label: 'Sub-Line Manager', icon: CreditCard, path: '/operations/treasury/sublines' },
    { label: 'Analytics', icon: TrendingUp, path: '/treasury/analytics' },
    { label: 'Deal Management', icon: FolderCog, path: '/treasury/deal-management' },
    { label: 'Import Data', icon: Upload, path: '/treasury/import' },
  ],
  admin: [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/admin' },
    { label: 'Integrations', icon: Plug, path: '/admin/integrations' },
    { label: 'API Keys', icon: Lock, path: '/admin/api-keys' },
    { label: 'Webhooks', icon: Database, path: '/admin/webhooks' },
    { label: 'Logs', icon: History, path: '/admin/logs' },
    { label: 'Settings', icon: Settings, path: '/admin/settings' },
  ],
};

export const modeConfig: Record<AppMode, { label: string; accentVar: string }> = {
  manda: { label: 'M&A', accentVar: '--accent-manda' },
  credit: { label: 'Credit', accentVar: '--accent-credit' },
  treasury: { label: 'Treasury', accentVar: '--accent-treasury' },
  admin: { label: 'Admin', accentVar: '--accent-admin' },
};

export const modeAccentColors: Record<AppMode, string> = {
  manda: '217 91% 60%',      // blue-600
  credit: '271 91% 65%',     // purple-500
  treasury: '160 84% 39%',   // emerald-600
  admin: '215 16% 47%',      // slate-600
};
