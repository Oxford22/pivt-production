import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Shield, Sparkles, ArrowRight, Building2 } from "lucide-react";

const ROLES = [
  { value: "ma_attorney", label: "M&A Attorney" },
  { value: "pe_vc", label: "PE/VC Professional" },
  { value: "corp_dev", label: "Corporate Development" },
  { value: "cfo_finance", label: "CFO/Finance" },
  { value: "investment_banker", label: "Investment Banker" },
  { value: "other", label: "Other" },
];

export default function TrialSignup() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [form, setForm] = useState({
    email: "",
    fullName: "",
    company: "",
    role: "",
    phone: "",
    agreedToTerms: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.agreedToTerms) {
      toast.error("Please agree to the Terms of Service and Privacy Policy");
      return;
    }

    setLoading(true);
    try {
      const redirectUrl = `${window.location.origin}/trial/new`;
      
      const { error } = await supabase.auth.signInWithOtp({
        email: form.email,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            full_name: form.fullName,
            company: form.company,
            role: form.role,
            phone: form.phone,
            is_trial: true,
          },
        },
      });

      if (error) throw error;

      setMagicLinkSent(true);
      toast.success("Check your email for the magic link!");
    } catch (error: any) {
      toast.error(error.message || "Failed to send magic link");
    } finally {
      setLoading(false);
    }
  };

  if (magicLinkSent) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
            <Sparkles className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-semibold">Check your email</h1>
          <p className="text-muted-foreground">
            We sent a magic link to <strong>{form.email}</strong>. Click the link to continue to your trial.
          </p>
          <Button variant="outline" onClick={() => setMagicLinkSent(false)}>
            Use a different email
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-6xl mx-auto py-12 px-4">
        <div className="grid lg:grid-cols-2 gap-12 items-start">
          {/* Left: Form */}
          <div className="space-y-8">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Start your free trial</h1>
              <p className="text-muted-foreground mt-2">
                Run PIVT on your actual deal. No credit card required.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email">Work email *</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@company.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="fullName">Full name *</Label>
                <Input
                  id="fullName"
                  placeholder="John Smith"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="company">Company name *</Label>
                <Input
                  id="company"
                  placeholder="Acme Partners"
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Role *</Label>
                <Select
                  value={form.role}
                  onValueChange={(value) => setForm({ ...form, role: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select your role" />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((role) => (
                      <SelectItem key={role.value} value={role.value}>
                        {role.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone (optional)</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>

              <div className="flex items-start space-x-3 pt-2">
                <Checkbox
                  id="terms"
                  checked={form.agreedToTerms}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, agreedToTerms: checked as boolean })
                  }
                />
                <Label htmlFor="terms" className="text-sm leading-relaxed cursor-pointer">
                  I agree to the{" "}
                  <a href="/terms" className="text-primary hover:underline">
                    Terms of Service
                  </a>{" "}
                  and{" "}
                  <a href="/privacy" className="text-primary hover:underline">
                    Privacy Policy
                  </a>
                </Label>
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? "Sending..." : "Continue"}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>

              <p className="text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <a href="/auth" className="text-primary hover:underline">
                  Sign in
                </a>
              </p>
            </form>

            <div className="flex items-center gap-2 text-sm text-muted-foreground justify-center">
              <Shield className="w-4 h-4" />
              Encrypted. Private. Your data is never shared.
            </div>
          </div>

          {/* Right: Trust section */}
          <div className="lg:pl-12 space-y-8">
            <div className="bg-muted/30 rounded-2xl p-8 space-y-6">
              <h3 className="font-semibold text-lg">Trusted by deal teams at</h3>
              <div className="grid grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className="h-12 bg-muted/50 rounded-lg flex items-center justify-center"
                  >
                    <Building2 className="w-6 h-6 text-muted-foreground/50" />
                  </div>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                Join 50+ firms already closing faster with PIVT
              </p>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold">What you get in your trial:</h3>
              <ul className="space-y-3 text-sm">
                {[
                  "Upload your cap table (CSV, Excel, or PDF)",
                  "AI-powered parsing with verification",
                  "Instant waterfall calculation",
                  "Audit-grade explainability",
                  "Scenario modeling at different exit values",
                  "Exportable reports (watermarked)",
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-primary text-xs">✓</span>
                    </div>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => navigate("/trial/new?sample=true")}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Try a sample deal instead
              </Button>
              
              <Button
                variant="default"
                className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700"
                onClick={() => navigate("/trial/demo")}
              >
                <ArrowRight className="w-4 h-4 mr-2" />
                Interactive Demo - No Sign Up Required
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
