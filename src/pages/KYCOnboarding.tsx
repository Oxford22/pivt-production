import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Upload, CheckCircle2 } from "lucide-react";

const personalInfoSchema = z.object({
  full_name: z.string().min(2, "Full name must be at least 2 characters"),
  date_of_birth: z.string().min(1, "Date of birth is required"),
  phone: z.string().min(10, "Valid phone number required"),
  address_line1: z.string().min(5, "Address is required"),
  address_line2: z.string().optional(),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required"),
  postal_code: z.string().min(3, "Postal code is required"),
  country: z.string().min(2, "Country is required"),
});

const bankDetailsSchema = z.object({
  bank_name: z.string().min(2, "Bank name is required"),
  account_number: z.string().min(8, "Valid account number required"),
  routing_number: z.string().min(9, "Valid routing number required"),
  swift_bic: z.string().optional(),
  iban: z.string().optional(),
  tax_id: z.string().min(9, "Valid tax ID required"),
});

type PersonalInfo = z.infer<typeof personalInfoSchema>;
type BankDetails = z.infer<typeof bankDetailsSchema>;

export default function KYCOnboarding() {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<{ [key: string]: File }>({});
  const [personalData, setPersonalData] = useState<PersonalInfo | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  const personalForm = useForm<PersonalInfo>({
    resolver: zodResolver(personalInfoSchema),
  });

  const bankForm = useForm<BankDetails>({
    resolver: zodResolver(bankDetailsSchema),
  });

  const progress = (step / 3) * 100;

  const handleFileChange = (type: string, file: File | null) => {
    if (file) {
      setUploadedFiles((prev) => ({ ...prev, [type]: file }));
    } else {
      setUploadedFiles((prev) => {
        const newFiles = { ...prev };
        delete newFiles[type];
        return newFiles;
      });
    }
  };

  const onPersonalInfoSubmit = (data: PersonalInfo) => {
    setPersonalData(data);
    setStep(2);
  };

  const onDocumentUpload = () => {
    if (Object.keys(uploadedFiles).length === 0) {
      toast({
        title: "Documents Required",
        description: "Please upload at least one identity document",
        variant: "destructive",
      });
      return;
    }
    setStep(3);
  };

  const onBankDetailsSubmit = async (bankData: BankDetails) => {
    if (!personalData) return;

    setIsSubmitting(true);

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Get recipient record
      const { data: recipient, error: recipientError } = await supabase
        .from("recipients")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (recipientError) throw recipientError;

      // Upload documents
      const documentUploads = Object.entries(uploadedFiles).map(
        async ([type, file]) => {
          const filePath = `${recipient.id}/${type}_${Date.now()}_${file.name}`;
          const { error: uploadError } = await supabase.storage
            .from("kyc-documents")
            .upload(filePath, file);

          if (uploadError) throw uploadError;

          // Insert document record
          const { error: docError } = await supabase
            .from("kyc_documents")
            .insert({
              recipient_id: recipient.id,
              document_type: type,
              file_path: filePath,
              file_name: file.name,
            });

          if (docError) throw docError;
        }
      );

      await Promise.all(documentUploads);

      // Insert KYC data
      const { error: kycError } = await supabase.from("kyc_data").insert({
        recipient_id: recipient.id,
        full_name: personalData.full_name,
        date_of_birth: personalData.date_of_birth,
        phone: personalData.phone,
        address_line1: personalData.address_line1,
        address_line2: personalData.address_line2,
        city: personalData.city,
        state: personalData.state,
        postal_code: personalData.postal_code,
        country: personalData.country,
        bank_name: bankData.bank_name,
        account_number: bankData.account_number,
        routing_number: bankData.routing_number,
        swift_bic: bankData.swift_bic,
        iban: bankData.iban,
        tax_id: bankData.tax_id,
        submitted_at: new Date().toISOString(),
      });

      if (kycError) throw kycError;

      // Update recipient status
      const { error: updateError } = await supabase
        .from("recipients")
        .update({ kyc_status: "submitted" })
        .eq("id", recipient.id);

      if (updateError) throw updateError;

      toast({
        title: "KYC Submitted Successfully",
        description: "Your information is under review",
      });

      navigate("/dashboard");
    } catch (error) {
      console.error("KYC submission error:", error);
      toast({
        title: "Submission Failed",
        description: "Please try again or contact support",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold text-foreground mb-2">
            KYC Verification
          </h1>
          <p className="text-muted-foreground">
            Complete your identity verification to receive payments
          </p>
        </div>

        <div className="mb-8">
          <Progress value={progress} className="h-2" />
          <div className="flex justify-between mt-2 text-sm text-muted-foreground">
            <span className={step >= 1 ? "text-primary" : ""}>
              Personal Info
            </span>
            <span className={step >= 2 ? "text-primary" : ""}>Documents</span>
            <span className={step >= 3 ? "text-primary" : ""}>
              Bank Details
            </span>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>
              {step === 1 && "Step 1: Personal Information"}
              {step === 2 && "Step 2: Identity Documents"}
              {step === 3 && "Step 3: Bank Details"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {step === 1 && (
              <form
                onSubmit={personalForm.handleSubmit(onPersonalInfoSubmit)}
                className="space-y-4"
              >
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="full_name">Full Legal Name</Label>
                    <Input
                      id="full_name"
                      {...personalForm.register("full_name")}
                    />
                    {personalForm.formState.errors.full_name && (
                      <p className="text-sm text-destructive mt-1">
                        {personalForm.formState.errors.full_name.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="date_of_birth">Date of Birth</Label>
                    <Input
                      id="date_of_birth"
                      type="date"
                      {...personalForm.register("date_of_birth")}
                    />
                    {personalForm.formState.errors.date_of_birth && (
                      <p className="text-sm text-destructive mt-1">
                        {personalForm.formState.errors.date_of_birth.message}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input id="phone" {...personalForm.register("phone")} />
                  {personalForm.formState.errors.phone && (
                    <p className="text-sm text-destructive mt-1">
                      {personalForm.formState.errors.phone.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="address_line1">Address Line 1</Label>
                  <Input
                    id="address_line1"
                    {...personalForm.register("address_line1")}
                  />
                  {personalForm.formState.errors.address_line1 && (
                    <p className="text-sm text-destructive mt-1">
                      {personalForm.formState.errors.address_line1.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="address_line2">
                    Address Line 2 (Optional)
                  </Label>
                  <Input
                    id="address_line2"
                    {...personalForm.register("address_line2")}
                  />
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="city">City</Label>
                    <Input id="city" {...personalForm.register("city")} />
                    {personalForm.formState.errors.city && (
                      <p className="text-sm text-destructive mt-1">
                        {personalForm.formState.errors.city.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="state">State</Label>
                    <Input id="state" {...personalForm.register("state")} />
                    {personalForm.formState.errors.state && (
                      <p className="text-sm text-destructive mt-1">
                        {personalForm.formState.errors.state.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="postal_code">Postal Code</Label>
                    <Input
                      id="postal_code"
                      {...personalForm.register("postal_code")}
                    />
                    {personalForm.formState.errors.postal_code && (
                      <p className="text-sm text-destructive mt-1">
                        {personalForm.formState.errors.postal_code.message}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <Label htmlFor="country">Country</Label>
                  <Input id="country" {...personalForm.register("country")} />
                  {personalForm.formState.errors.country && (
                    <p className="text-sm text-destructive mt-1">
                      {personalForm.formState.errors.country.message}
                    </p>
                  )}
                </div>

                <Button type="submit" className="w-full">
                  Continue to Documents
                </Button>
              </form>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div className="space-y-4">
                  <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
                    <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <Label
                      htmlFor="id_front"
                      className="cursor-pointer text-primary hover:underline"
                    >
                      Upload Government ID (Front)
                    </Label>
                    <Input
                      id="id_front"
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={(e) =>
                        handleFileChange("id_front", e.target.files?.[0] || null)
                      }
                    />
                    {uploadedFiles.id_front && (
                      <div className="mt-2 flex items-center justify-center gap-2 text-success">
                        <CheckCircle2 className="h-4 w-4" />
                        <span className="text-sm">
                          {uploadedFiles.id_front.name}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
                    <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <Label
                      htmlFor="id_back"
                      className="cursor-pointer text-primary hover:underline"
                    >
                      Upload Government ID (Back)
                    </Label>
                    <Input
                      id="id_back"
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={(e) =>
                        handleFileChange("id_back", e.target.files?.[0] || null)
                      }
                    />
                    {uploadedFiles.id_back && (
                      <div className="mt-2 flex items-center justify-center gap-2 text-success">
                        <CheckCircle2 className="h-4 w-4" />
                        <span className="text-sm">
                          {uploadedFiles.id_back.name}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
                    <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <Label
                      htmlFor="proof_of_address"
                      className="cursor-pointer text-primary hover:underline"
                    >
                      Upload Proof of Address (Optional)
                    </Label>
                    <Input
                      id="proof_of_address"
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={(e) =>
                        handleFileChange(
                          "proof_of_address",
                          e.target.files?.[0] || null
                        )
                      }
                    />
                    {uploadedFiles.proof_of_address && (
                      <div className="mt-2 flex items-center justify-center gap-2 text-success">
                        <CheckCircle2 className="h-4 w-4" />
                        <span className="text-sm">
                          {uploadedFiles.proof_of_address.name}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex gap-4">
                  <Button
                    variant="outline"
                    onClick={() => setStep(1)}
                    className="flex-1"
                  >
                    Back
                  </Button>
                  <Button onClick={onDocumentUpload} className="flex-1">
                    Continue to Bank Details
                  </Button>
                </div>
              </div>
            )}

            {step === 3 && (
              <form
                onSubmit={bankForm.handleSubmit(onBankDetailsSubmit)}
                className="space-y-4"
              >
                <div>
                  <Label htmlFor="bank_name">Bank Name</Label>
                  <Input id="bank_name" {...bankForm.register("bank_name")} />
                  {bankForm.formState.errors.bank_name && (
                    <p className="text-sm text-destructive mt-1">
                      {bankForm.formState.errors.bank_name.message}
                    </p>
                  )}
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="account_number">Account Number</Label>
                    <Input
                      id="account_number"
                      {...bankForm.register("account_number")}
                    />
                    {bankForm.formState.errors.account_number && (
                      <p className="text-sm text-destructive mt-1">
                        {bankForm.formState.errors.account_number.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="routing_number">Routing Number</Label>
                    <Input
                      id="routing_number"
                      {...bankForm.register("routing_number")}
                    />
                    {bankForm.formState.errors.routing_number && (
                      <p className="text-sm text-destructive mt-1">
                        {bankForm.formState.errors.routing_number.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="swift_bic">SWIFT/BIC (Optional)</Label>
                    <Input
                      id="swift_bic"
                      {...bankForm.register("swift_bic")}
                    />
                  </div>
                  <div>
                    <Label htmlFor="iban">IBAN (Optional)</Label>
                    <Input id="iban" {...bankForm.register("iban")} />
                  </div>
                </div>

                <div>
                  <Label htmlFor="tax_id">Tax ID / SSN</Label>
                  <Input id="tax_id" {...bankForm.register("tax_id")} />
                  {bankForm.formState.errors.tax_id && (
                    <p className="text-sm text-destructive mt-1">
                      {bankForm.formState.errors.tax_id.message}
                    </p>
                  )}
                </div>

                <div className="flex gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(2)}
                    className="flex-1"
                    disabled={isSubmitting}
                  >
                    Back
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      "Submit KYC"
                    )}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
