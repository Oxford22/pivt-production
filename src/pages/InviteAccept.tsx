import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, UserPlus, AlertCircle } from "lucide-react";
import { z } from "zod";

const signupSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  password: z.string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be less than 72 characters"),
});

interface InviteData {
  id: string;
  email: string;
  organization_id: string | null;
  role: string;
  expires_at: string;
  org_name?: string | null;
}

export default function InviteAccept() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [invite, setInvite] = useState<InviteData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [password, setPassword] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const fetchInvite = async () => {
      if (!token) {
        setError("Invalid invite link");
        setLoading(false);
        return;
      }

      try {
        // Query organization_invites with organization name
        const { data, error: fetchError } = await supabase
          .from("organization_invites")
          .select("id, email, organization_id, role, expires_at, organizations(name)")
          .eq("token", token)
          .is("accepted_at", null)
          .maybeSingle();

        if (fetchError) {
          console.error("Fetch error:", fetchError);
          setError("This invite link is invalid or has already been used");
          setLoading(false);
          return;
        }

        if (!data) {
          setError("This invite link is invalid or has already been used");
          setLoading(false);
          return;
        }

        if (new Date(data.expires_at) < new Date()) {
          setError("This invite link has expired");
          setLoading(false);
          return;
        }

        // Extract organization name from nested object
        const orgData = data.organizations as { name: string } | null;
        
        setInvite({
          id: data.id,
          email: data.email,
          organization_id: data.organization_id,
          role: data.role,
          expires_at: data.expires_at,
          org_name: orgData?.name ?? null,
        });
      } catch {
        setError("Failed to load invite");
      } finally {
        setLoading(false);
      }
    };

    fetchInvite();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const result = signupSchema.safeParse({ firstName, lastName, password });
    if (!result.success) {
      const errors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        const field = err.path[0] as string;
        errors[field] = err.message;
      });
      setFormErrors(errors);
      return;
    }

    if (!invite) return;

    setFormErrors({});
    setSubmitting(true);

    try {
      // Create the user account
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: invite.email,
        password: result.data.password,
        options: {
          emailRedirectTo: `${window.location.origin}/deals`,
          data: {
            full_name: `${result.data.firstName} ${result.data.lastName}`,
            organization_id: invite.organization_id,
          },
        },
      });

      if (authError) throw authError;

      // Mark invite as accepted
      await supabase
        .from("organization_invites")
        .update({ accepted_at: new Date().toISOString() })
        .eq("id", invite.id);

      // Update profile with organization
      if (authData.user && invite.organization_id) {
        await supabase
          .from("profiles")
          .update({ 
            organization_id: invite.organization_id,
            full_name: `${result.data.firstName} ${result.data.lastName}`,
          })
          .eq("id", authData.user.id);
      }

      toast.success("Account created successfully!");
      navigate("/deals");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to create account";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
              <AlertCircle className="w-6 h-6 text-destructive" />
            </div>
            <CardTitle className="text-2xl">Invalid Invite</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/auth">
              <Button variant="outline" className="w-full">
                Go to Sign In
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Join {invite?.org_name || "the team"}</CardTitle>
          <CardDescription>
            Create your account to accept the invitation to join as {invite?.role}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={invite?.email || ""}
                disabled
                className="bg-muted"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    setFormErrors((prev) => ({ ...prev, firstName: "" }));
                  }}
                  className={formErrors.firstName ? "border-destructive" : ""}
                  disabled={submitting}
                />
                {formErrors.firstName && (
                  <p className="text-sm text-destructive">{formErrors.firstName}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    setFormErrors((prev) => ({ ...prev, lastName: "" }));
                  }}
                  className={formErrors.lastName ? "border-destructive" : ""}
                  disabled={submitting}
                />
                {formErrors.lastName && (
                  <p className="text-sm text-destructive">{formErrors.lastName}</p>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFormErrors((prev) => ({ ...prev, password: "" }));
                }}
                className={formErrors.password ? "border-destructive" : ""}
                disabled={submitting}
              />
              {formErrors.password && (
                <p className="text-sm text-destructive">{formErrors.password}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Must be at least 8 characters
              </p>
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <UserPlus className="w-4 h-4 mr-2" />
              )}
              Create Account
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
