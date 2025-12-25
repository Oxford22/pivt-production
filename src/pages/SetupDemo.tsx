import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { CheckCircle2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function SetupDemo() {
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const navigate = useNavigate();

  const setupDemoData = async () => {
    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast.error("Not authenticated");
      return;
    }

    setLoading(true);
    try {
      // 1. Assign user as deal_admin role
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({
          user_id: user.id,
          role: 'deal_admin',
          deal_id: null,
        });

      if (roleError) throw roleError;

      // 2. Create a demo deal
      const { data: deal, error: dealError } = await supabase
        .from('deals')
        .insert({
          name: 'Acme Corp Acquisition',
          total_consideration: 50000000,
          closing_date: '2025-11-20',
          status: 'ready',
          created_by: user.id,
          waterfall_approved_buyer: true,
          waterfall_approved_seller: true,
        })
        .select()
        .single();

      if (dealError) throw dealError;

      // 3. Assign user role for this specific deal
      const { error: dealRoleError } = await supabase
        .from('user_roles')
        .insert({
          user_id: user.id,
          role: 'deal_admin',
          deal_id: deal.id,
        });

      if (dealRoleError) throw dealRoleError;

      // 4. Create waterfall tiers
      const tiers = [
        {
          deal_id: deal.id,
          tier_number: 1,
          tier_name: 'Debt',
          tier_type: 'debt' as const,
          total_amount: 10000000,
          description: 'Priority creditors',
        },
        {
          deal_id: deal.id,
          tier_number: 2,
          tier_name: 'Preferred Equity',
          tier_type: 'preferred_equity' as const,
          total_amount: 15000000,
          description: 'Preferred shareholders',
        },
        {
          deal_id: deal.id,
          tier_number: 3,
          tier_name: 'Common Equity',
          tier_type: 'common_equity' as const,
          total_amount: 25000000,
          description: 'Common shareholders',
        },
      ];

      const { error: tiersError } = await supabase
        .from('waterfall_tiers')
        .insert(tiers);

      if (tiersError) throw tiersError;

      // 5. Create sample recipients
      const recipients = [
        {
          deal_id: deal.id,
          full_name: 'First National Bank',
          email: 'lending@firstnational.com',
          recipient_type: 'Secured creditor',
          gross_amount: 7000000,
          net_amount: 7000000,
          kyc_status: 'approved' as const,
          bank_validated: true,
        },
        {
          deal_id: deal.id,
          full_name: 'Regional Credit Union',
          email: 'accounts@regional.com',
          recipient_type: 'Secured creditor',
          gross_amount: 3000000,
          net_amount: 3000000,
          kyc_status: 'approved' as const,
          bank_validated: true,
        },
      ];

      const { error: recipientsError } = await supabase
        .from('recipients')
        .insert(recipients);

      if (recipientsError) throw recipientsError;

      // 6. Create audit log entry
      await supabase
        .from('audit_log')
        .insert({
          deal_id: deal.id,
          user_id: user.id,
          action_type: 'deal_created',
          action_description: 'Demo deal and data created',
          entity_type: 'deal',
          entity_id: deal.id,
        });

      setCompleted(true);
      toast.success("Demo data created successfully!");
    } catch (error: any) {
      console.error("Error setting up demo data:", error);
      toast.error(error.message || "Failed to create demo data");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md border-border">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-semibold">Welcome to PIVT</CardTitle>
          <CardDescription>
            Set up demo data to explore the platform
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!completed ? (
            <>
              <p className="text-sm text-muted-foreground text-center">
                This will create:
              </p>
              <ul className="text-sm text-muted-foreground space-y-2">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-accent" />
                  <span>A demo M&A deal worth $50M</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-accent" />
                  <span>Waterfall structure with 3 tiers</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-accent" />
                  <span>Sample recipients and creditors</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-accent" />
                  <span>Deal Admin role assignment</span>
                </li>
              </ul>
              <Button
                onClick={setupDemoData}
                disabled={loading}
                className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
              >
                {loading ? "Creating demo data..." : "Create Demo Data"}
              </Button>
            </>
          ) : (
            <>
              <div className="text-center py-6">
                <div className="mx-auto w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mb-4">
                  <CheckCircle2 className="h-8 w-8 text-success" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">All set!</h3>
                <p className="text-sm text-muted-foreground">
                  Your demo data has been created
                </p>
              </div>
              <Button
                onClick={() => navigate("/")}
                className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
              >
                Go to Dashboard
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
