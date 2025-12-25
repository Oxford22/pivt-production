import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Plus, 
  FileText, 
  AlertTriangle, 
  CheckCircle, 
  Clock,
  MoreVertical,
  Trash2,
  LogOut,
  Settings,
  User
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Deal {
  id: string;
  name: string;
  amount: number | null;
  status: string;
  issues_count: number;
  resolved_count: number;
  recipients_count: number;
  created_at: string;
  updated_at: string;
}

interface Profile {
  full_name: string | null;
  company_name: string | null;
  free_deal_used: boolean;
  subscription_status: string;
}

export default function SMBDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/smb/login');
        return;
      }

      // Use mock data - SMB tables don't exist yet
      setProfile({
        full_name: 'Demo User',
        company_name: 'Demo Company',
        free_deal_used: false,
        subscription_status: 'active'
      });
      setDeals([]);
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load your deals',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  }

  async function createDeal() {
    setCreating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Mock deal creation - table doesn't exist
      const mockDealId = `deal-${Date.now()}`;
      toast({
        title: 'Demo Mode',
        description: 'SMB features are in demo mode. Database tables not configured.',
      });
      navigate(`/smb/deal/${mockDealId}`);
    } catch (error) {
      console.error('Error creating deal:', error);
      toast({
        title: 'Error',
        description: 'Failed to create deal',
        variant: 'destructive'
      });
    } finally {
      setCreating(false);
    }
  }

  async function deleteDeal(dealId: string) {
    try {
      // Mock delete - table doesn't exist
      setDeals(deals.filter(d => d.id !== dealId));
      toast({
        title: 'Deal deleted',
        description: 'The deal has been removed'
      });
    } catch (error) {
      console.error('Error deleting deal:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete deal',
        variant: 'destructive'
      });
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate('/smb');
  }

  function getStatusBadge(status: string) {
    switch (status) {
      case 'draft':
        return <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" />Draft</Badge>;
      case 'processing':
        return <Badge variant="secondary" className="bg-blue-100 text-blue-700"><Clock className="h-3 w-3 mr-1" />Processing</Badge>;
      case 'issues':
        return <Badge variant="destructive"><AlertTriangle className="h-3 w-3 mr-1" />Issues Found</Badge>;
      case 'ready':
        return <Badge variant="default" className="bg-green-100 text-green-700"><CheckCircle className="h-3 w-3 mr-1" />Ready</Badge>;
      case 'completed':
        return <Badge variant="default" className="bg-gray-100 text-gray-700"><CheckCircle className="h-3 w-3 mr-1" />Completed</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  }

  function formatCurrency(amount: number | null) {
    if (!amount) return '-';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link to="/smb/dashboard" className="text-2xl font-bold text-blue-600">PIVT</Link>
          <div className="flex items-center gap-4">
            {profile && !profile.free_deal_used && (
              <Badge variant="secondary" className="bg-green-100 text-green-700">
                Free Deal Available
              </Badge>
            )}
            {profile?.subscription_status === 'active' && (
              <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                Pro
              </Badge>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <User className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => navigate('/smb/settings')}>
                  <Settings className="h-4 w-4 mr-2" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Your Deals</h1>
            <p className="text-gray-600">Manage your M&A deal verifications</p>
          </div>
          <Button onClick={createDeal} disabled={creating}>
            <Plus className="h-4 w-4 mr-2" />
            {creating ? 'Creating...' : 'New Deal'}
          </Button>
        </div>

        {deals.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No deals yet</h3>
              <p className="text-gray-600 mb-4">
                Create your first deal to start verifying wire instructions
              </p>
              <Button onClick={createDeal} disabled={creating}>
                <Plus className="h-4 w-4 mr-2" />
                Create First Deal
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {deals.map((deal) => (
              <Card 
                key={deal.id} 
                className="hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => navigate(`/smb/deals/${deal.id}`)}
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold">{deal.name}</h3>
                        {getStatusBadge(deal.status)}
                      </div>
                      <div className="flex items-center gap-6 text-sm text-gray-600">
                        <span>{formatCurrency(deal.amount)}</span>
                        <span>{deal.recipients_count} recipients</span>
                        {deal.issues_count > 0 && (
                          <span className="text-red-600">
                            {deal.issues_count - deal.resolved_count} open issues
                          </span>
                        )}
                        <span>Created {formatDate(deal.created_at)}</span>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem 
                          className="text-red-600"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteDeal(deal.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
