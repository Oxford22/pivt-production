import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Building2, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Loader2,
  Shield,
  Link,
  CreditCard
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useBankingVerification } from '@/hooks/useBankingVerification';

interface BankVerificationFormProps {
  partyId: string;
  partyName: string;
  partyEmail: string;
  existingBankDetails?: {
    bank_name: string;
    routing_number: string;
    account_number: string;
    swift_code?: string;
    account_holder_name: string;
  };
  onVerificationComplete?: (verified: boolean) => void;
}

export function BankVerificationForm({
  partyId,
  partyName,
  partyEmail,
  existingBankDetails,
  onVerificationComplete
}: BankVerificationFormProps) {
  const {
    validateABA,
    validateSWIFT,
    validateIBAN,
    detectWireChanges,
    verifyBankAccount,
    initiatePlaidVerification,
    isValidating,
    isVerifying
  } = useBankingVerification();

  const [bankDetails, setBankDetails] = useState({
    bank_name: existingBankDetails?.bank_name || '',
    routing_number: existingBankDetails?.routing_number || '',
    account_number: existingBankDetails?.account_number || '',
    swift_code: existingBankDetails?.swift_code || '',
    account_holder_name: existingBankDetails?.account_holder_name || partyName
  });

  const [validationResults, setValidationResults] = useState<{
    routing?: { valid: boolean; error?: string };
    swift?: { valid: boolean; error?: string };
  }>({});

  const [wireChanges, setWireChanges] = useState<{
    hasChanges: boolean;
    changes: Array<{ field: string; old: string; new: string; severity: string }>;
  } | null>(null);

  const [verificationMethod, setVerificationMethod] = useState<'manual' | 'plaid'>('manual');

  const handleRoutingValidation = useCallback(async () => {
    if (!bankDetails.routing_number) return;
    const result = await validateABA(bankDetails.routing_number);
    setValidationResults(prev => ({ ...prev, routing: result }));
  }, [bankDetails.routing_number, validateABA]);

  const handleSwiftValidation = useCallback(async () => {
    if (!bankDetails.swift_code) return;
    const result = await validateSWIFT(bankDetails.swift_code);
    setValidationResults(prev => ({ ...prev, swift: result }));
  }, [bankDetails.swift_code, validateSWIFT]);

  const handleDetectChanges = useCallback(async () => {
    if (!existingBankDetails) return;
    const result = await detectWireChanges(existingBankDetails, bankDetails);
    setWireChanges(result);
  }, [existingBankDetails, bankDetails, detectWireChanges]);

  const handleManualVerification = useCallback(async () => {
    // First validate
    const abaResult = await validateABA(bankDetails.routing_number);
    if (!abaResult.valid) {
      setValidationResults(prev => ({ ...prev, routing: abaResult }));
      return;
    }

    if (bankDetails.swift_code) {
      const swiftResult = await validateSWIFT(bankDetails.swift_code);
      if (!swiftResult.valid) {
        setValidationResults(prev => ({ ...prev, swift: swiftResult }));
        return;
      }
    }

    // Check for changes if existing details
    if (existingBankDetails) {
      await handleDetectChanges();
    }

    // Proceed with verification
    const result = await verifyBankAccount(partyId, bankDetails, 'manual');
    onVerificationComplete?.(result.verified);
  }, [bankDetails, partyId, existingBankDetails, validateABA, validateSWIFT, handleDetectChanges, verifyBankAccount, onVerificationComplete]);

  const handlePlaidVerification = useCallback(async () => {
    const result = await initiatePlaidVerification(partyId, partyEmail);
    if (result?.success) {
      // In production, would open Plaid Link with the link_token
      console.log('Plaid link token:', result.link_token);
    }
  }, [partyId, partyEmail, initiatePlaidVerification]);

  const ValidationIcon = ({ result }: { result?: { valid: boolean; error?: string } }) => {
    if (!result) return null;
    if (result.valid) return <CheckCircle2 className="w-4 h-4 text-green-500" />;
    return <XCircle className="w-4 h-4 text-destructive" />;
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Building2 className="w-5 h-5 text-primary" />
          </div>
          <div>
            <CardTitle>Bank Account Verification</CardTitle>
            <CardDescription>Verify banking details for {partyName}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <Tabs value={verificationMethod} onValueChange={(v) => setVerificationMethod(v as 'manual' | 'plaid')}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="manual" className="flex items-center gap-2">
              <CreditCard className="w-4 h-4" />
              Manual Entry
            </TabsTrigger>
            <TabsTrigger value="plaid" className="flex items-center gap-2">
              <Link className="w-4 h-4" />
              Plaid Verification
            </TabsTrigger>
          </TabsList>

          <TabsContent value="manual" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="bank_name">Bank Name</Label>
                <Input
                  id="bank_name"
                  value={bankDetails.bank_name}
                  onChange={(e) => setBankDetails(prev => ({ ...prev, bank_name: e.target.value }))}
                  placeholder="e.g., Chase, Bank of America"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="account_holder_name">Account Holder Name</Label>
                <Input
                  id="account_holder_name"
                  value={bankDetails.account_holder_name}
                  onChange={(e) => setBankDetails(prev => ({ ...prev, account_holder_name: e.target.value }))}
                  placeholder="Name on account"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="routing_number" className="flex items-center gap-2">
                  Routing Number (ABA)
                  <ValidationIcon result={validationResults.routing} />
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="routing_number"
                    value={bankDetails.routing_number}
                    onChange={(e) => setBankDetails(prev => ({ ...prev, routing_number: e.target.value }))}
                    onBlur={handleRoutingValidation}
                    placeholder="9 digits"
                    maxLength={9}
                    className={validationResults.routing?.valid === false ? 'border-destructive' : ''}
                  />
                </div>
                {validationResults.routing?.error && (
                  <p className="text-xs text-destructive">{validationResults.routing.error}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="account_number">Account Number</Label>
                <Input
                  id="account_number"
                  type="password"
                  value={bankDetails.account_number}
                  onChange={(e) => setBankDetails(prev => ({ ...prev, account_number: e.target.value }))}
                  placeholder="Enter account number"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="swift_code" className="flex items-center gap-2">
                SWIFT/BIC Code (International Only)
                <ValidationIcon result={validationResults.swift} />
              </Label>
              <Input
                id="swift_code"
                value={bankDetails.swift_code}
                onChange={(e) => setBankDetails(prev => ({ ...prev, swift_code: e.target.value.toUpperCase() }))}
                onBlur={handleSwiftValidation}
                placeholder="e.g., CHASUS33"
                maxLength={11}
                className={validationResults.swift?.valid === false ? 'border-destructive' : ''}
              />
              {validationResults.swift?.error && (
                <p className="text-xs text-destructive">{validationResults.swift.error}</p>
              )}
            </div>

            {/* Wire Changes Alert */}
            <AnimatePresence>
              {wireChanges?.hasChanges && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="bg-destructive/10 border border-destructive/20 rounded-lg p-4"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <AlertTriangle className="w-5 h-5 text-destructive" />
                    <span className="font-semibold text-destructive">Wire Instruction Changes Detected</span>
                  </div>
                  <div className="space-y-2">
                    {wireChanges.changes.map((change, idx) => (
                      <div key={idx} className="flex items-center justify-between text-sm bg-background/50 rounded p-2">
                        <span className="font-medium capitalize">{change.field.replace('_', ' ')}</span>
                        <div className="flex items-center gap-2">
                          <Badge variant={change.severity === 'critical' ? 'destructive' : 'secondary'}>
                            {change.severity}
                          </Badge>
                          <span className="text-muted-foreground line-through">{change.old}</span>
                          <span>→</span>
                          <span className="font-mono">{change.new}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-3">
                    Review changes carefully. Critical changes require callback verification.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            <Button 
              onClick={handleManualVerification} 
              disabled={isValidating || isVerifying}
              className="w-full"
            >
              {isVerifying ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4 mr-2" />
                  Verify Bank Account
                </>
              )}
            </Button>
          </TabsContent>

          <TabsContent value="plaid" className="mt-4">
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <Link className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Connect via Plaid</h3>
                <p className="text-muted-foreground text-sm mt-1">
                  Securely verify bank account ownership by connecting directly to the financial institution
                </p>
              </div>
              <div className="bg-muted/50 rounded-lg p-4 text-sm text-left space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  <span>Instant account verification</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  <span>Account ownership confirmation</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  <span>Real-time balance check</span>
                </div>
              </div>
              <Button 
                onClick={handlePlaidVerification}
                disabled={isVerifying}
                className="w-full"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Link className="w-4 h-4 mr-2" />
                    Connect Bank Account
                  </>
                )}
              </Button>
              <p className="text-xs text-muted-foreground">
                A verification link will be sent to {partyEmail}
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}