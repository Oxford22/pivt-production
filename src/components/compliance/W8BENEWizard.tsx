import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { 
  Building2, 
  Globe, 
  AlertTriangle, 
  CheckCircle2, 
  ChevronRight, 
  ChevronLeft,
  Users,
  FileText,
  Shield
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface W8Questions {
  isFinancialInstitution: boolean;
  isBankOrSimilar: boolean;
  isInsuranceCompany: boolean;
  isInvestmentFund: boolean;
  isPubliclyTraded: boolean;
  stockExchange?: string;
  passiveIncomePercentage: number;
  passiveAssetPercentage: number;
  hasSubstantialUSOwners: boolean;
  substantialUSOwners: USOwner[];
  countryOfIncorporation: string;
  entityName: string;
  entityType: string;
  claimsTreatyBenefits: boolean;
  treatyCountry?: string;
  treatyArticle?: string;
  withholdingRate?: number;
}

interface USOwner {
  name: string;
  address: string;
  tin: string;
  ownershipPercentage: number;
}

interface WizardResult {
  chapter4Status: string;
  withholdingRate: number;
  requiresUBODisclosure: boolean;
  uboThreshold: number;
  formSections: string[];
  validationMessages: string[];
  riskLevel: 'low' | 'medium' | 'high';
  nextSteps: string[];
}

interface W8BENEWizardProps {
  recipientId: string;
  entityName: string;
  onComplete: (result: WizardResult) => void;
  onCancel: () => void;
}

const STEPS = [
  { id: 'entity', title: 'Entity Classification', icon: Building2 },
  { id: 'income', title: 'Income Analysis', icon: Globe },
  { id: 'owners', title: 'US Owners', icon: Users },
  { id: 'review', title: 'Review & Sign', icon: FileText },
];

export const W8BENEWizard: React.FC<W8BENEWizardProps> = ({
  recipientId,
  entityName,
  onComplete,
  onCancel
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<WizardResult | null>(null);
  
  const [answers, setAnswers] = useState<W8Questions>({
    isFinancialInstitution: false,
    isBankOrSimilar: false,
    isInsuranceCompany: false,
    isInvestmentFund: false,
    isPubliclyTraded: false,
    passiveIncomePercentage: 0,
    passiveAssetPercentage: 0,
    hasSubstantialUSOwners: false,
    substantialUSOwners: [],
    countryOfIncorporation: '',
    entityName: entityName,
    entityType: '',
    claimsTreatyBenefits: false
  });

  const updateAnswer = <K extends keyof W8Questions>(key: K, value: W8Questions[K]) => {
    setAnswers(prev => ({ ...prev, [key]: value }));
  };

  const addUSOwner = () => {
    setAnswers(prev => ({
      ...prev,
      substantialUSOwners: [
        ...prev.substantialUSOwners,
        { name: '', address: '', tin: '', ownershipPercentage: 0 }
      ]
    }));
  };

  const updateUSOwner = (index: number, field: keyof USOwner, value: string | number) => {
    setAnswers(prev => ({
      ...prev,
      substantialUSOwners: prev.substantialUSOwners.map((owner, i) => 
        i === index ? { ...owner, [field]: value } : owner
      )
    }));
  };

  const removeUSOwner = (index: number) => {
    setAnswers(prev => ({
      ...prev,
      substantialUSOwners: prev.substantialUSOwners.filter((_, i) => i !== index)
    }));
  };

  const determineStatus = async () => {
    setIsProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke('tax-form-wizard', {
        body: { action: 'determine_status', data: { answers } }
      });

      if (error) throw error;
      setResult(data.result);
      setCurrentStep(3); // Move to review step
    } catch (error) {
      console.error('Status determination error:', error);
      toast.error('Failed to determine tax status');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleNext = () => {
    if (currentStep === 2) {
      determineStatus();
    } else {
      setCurrentStep(prev => Math.min(prev + 1, STEPS.length - 1));
    }
  };

  const handleBack = () => {
    setCurrentStep(prev => Math.max(prev - 1, 0));
  };

  const handleSign = async () => {
    if (!result) return;
    
    setIsProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke('tax-form-wizard', {
        body: {
          action: 'sign_form',
          data: {
            recipient_id: recipientId,
            form_type: 'W-8BEN-E',
            form_data: { answers, result },
            consent_checked: true
          }
        }
      });

      if (error) throw error;
      
      toast.success('W-8BEN-E signed successfully');
      onComplete(result);
    } catch (error) {
      console.error('Signing error:', error);
      toast.error('Failed to sign form');
    } finally {
      setIsProcessing(false);
    }
  };

  const progress = ((currentStep + 1) / STEPS.length) * 100;

  const getRiskBadge = (level: string) => {
    switch (level) {
      case 'low':
        return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">Low Risk</Badge>;
      case 'medium':
        return <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">Medium Risk</Badge>;
      case 'high':
        return <Badge className="bg-red-500/20 text-red-400 border-red-500/30">High Risk</Badge>;
      default:
        return null;
    }
  };

  return (
    <Card className="glass-card-ive w-full max-w-2xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              W-8BEN-E Tax Classification
            </CardTitle>
            <CardDescription>
              Foreign Entity Tax Documentation for {entityName}
            </CardDescription>
          </div>
          <Badge variant="outline" className="text-xs">
            Step {currentStep + 1} of {STEPS.length}
          </Badge>
        </div>
        <Progress value={progress} className="mt-4" />
        
        {/* Step indicators */}
        <div className="flex justify-between mt-4">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            const isActive = index === currentStep;
            const isComplete = index < currentStep;
            
            return (
              <div 
                key={step.id}
                className={`flex flex-col items-center gap-1 ${
                  isActive ? 'text-primary' : isComplete ? 'text-emerald-500' : 'text-muted-foreground'
                }`}
              >
                <div className={`p-2 rounded-full ${
                  isActive ? 'bg-primary/20' : isComplete ? 'bg-emerald-500/20' : 'bg-muted'
                }`}>
                  {isComplete ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <Icon className="h-4 w-4" />
                  )}
                </div>
                <span className="text-xs">{step.title}</span>
              </div>
            );
          })}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Step 1: Entity Classification */}
        {currentStep === 0 && (
          <div className="space-y-6">
            <div className="space-y-4">
              <Label className="text-base font-medium">Is your entity a Financial Institution?</Label>
              <p className="text-sm text-muted-foreground">
                This includes banks, investment funds, insurance companies, and similar entities.
              </p>
              
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <Checkbox 
                    id="bank"
                    checked={answers.isBankOrSimilar}
                    onCheckedChange={(checked) => updateAnswer('isBankOrSimilar', checked as boolean)}
                  />
                  <Label htmlFor="bank" className="text-sm">Bank, Credit Union, or similar depository institution</Label>
                </div>
                
                <div className="flex items-center space-x-3">
                  <Checkbox 
                    id="insurance"
                    checked={answers.isInsuranceCompany}
                    onCheckedChange={(checked) => updateAnswer('isInsuranceCompany', checked as boolean)}
                  />
                  <Label htmlFor="insurance" className="text-sm">Insurance company (life, property, casualty)</Label>
                </div>
                
                <div className="flex items-center space-x-3">
                  <Checkbox 
                    id="fund"
                    checked={answers.isInvestmentFund}
                    onCheckedChange={(checked) => updateAnswer('isInvestmentFund', checked as boolean)}
                  />
                  <Label htmlFor="fund" className="text-sm">Investment fund (hedge fund, PE fund, mutual fund)</Label>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <Label className="text-base font-medium">Is your entity publicly traded?</Label>
              <RadioGroup 
                value={answers.isPubliclyTraded ? 'yes' : 'no'}
                onValueChange={(val) => updateAnswer('isPubliclyTraded', val === 'yes')}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="yes" id="public-yes" />
                  <Label htmlFor="public-yes">Yes, shares are publicly traded</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="no" id="public-no" />
                  <Label htmlFor="public-no">No, privately held</Label>
                </div>
              </RadioGroup>
              
              {answers.isPubliclyTraded && (
                <Input 
                  placeholder="Stock exchange name (e.g., NYSE, NASDAQ, LSE)"
                  value={answers.stockExchange || ''}
                  onChange={(e) => updateAnswer('stockExchange', e.target.value)}
                />
              )}
            </div>

            <div className="space-y-2">
              <Label>Country of Incorporation</Label>
              <Input 
                placeholder="e.g., United Kingdom, Germany, Singapore"
                value={answers.countryOfIncorporation}
                onChange={(e) => updateAnswer('countryOfIncorporation', e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Step 2: Income Analysis */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Passive Income Test</AlertTitle>
              <AlertDescription>
                If more than 50% of your income comes from passive sources (dividends, interest, rents, royalties),
                you may be classified as a Passive NFFE and required to disclose US owners.
              </AlertDescription>
            </Alert>

            <div className="space-y-4">
              <Label className="text-base font-medium">
                What percentage of your entity's gross income comes from passive sources?
              </Label>
              <p className="text-sm text-muted-foreground">
                Passive sources include: dividends, interest, rents, royalties, annuities, capital gains from sales of property
              </p>
              <div className="flex items-center gap-4">
                <Input 
                  type="number"
                  min={0}
                  max={100}
                  value={answers.passiveIncomePercentage}
                  onChange={(e) => updateAnswer('passiveIncomePercentage', parseInt(e.target.value) || 0)}
                  className="w-24"
                />
                <span className="text-muted-foreground">%</span>
                <Progress value={answers.passiveIncomePercentage} className="flex-1" />
              </div>
            </div>

            <div className="space-y-4">
              <Label className="text-base font-medium">
                What percentage of your entity's assets produce passive income?
              </Label>
              <div className="flex items-center gap-4">
                <Input 
                  type="number"
                  min={0}
                  max={100}
                  value={answers.passiveAssetPercentage}
                  onChange={(e) => updateAnswer('passiveAssetPercentage', parseInt(e.target.value) || 0)}
                  className="w-24"
                />
                <span className="text-muted-foreground">%</span>
                <Progress value={answers.passiveAssetPercentage} className="flex-1" />
              </div>
            </div>

            {(answers.passiveIncomePercentage > 50 || answers.passiveAssetPercentage > 50) && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Passive NFFE Classification</AlertTitle>
                <AlertDescription>
                  Based on your answers, your entity will be classified as a <strong>Passive NFFE</strong>.
                  You will need to disclose all Substantial U.S. Owners (individuals owning more than 10%).
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}

        {/* Step 3: US Owners */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div className="space-y-4">
              <Label className="text-base font-medium">
                Does your entity have any Substantial U.S. Owners?
              </Label>
              <p className="text-sm text-muted-foreground">
                A Substantial U.S. Owner is any U.S. person who owns more than 10% of the entity
                (or 25% for Active NFFEs).
              </p>
              
              <RadioGroup 
                value={answers.hasSubstantialUSOwners ? 'yes' : 'no'}
                onValueChange={(val) => updateAnswer('hasSubstantialUSOwners', val === 'yes')}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="yes" id="ubo-yes" />
                  <Label htmlFor="ubo-yes">Yes, there are U.S. owners to disclose</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="no" id="ubo-no" />
                  <Label htmlFor="ubo-no">No Substantial U.S. Owners</Label>
                </div>
              </RadioGroup>
            </div>

            {answers.hasSubstantialUSOwners && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-base font-medium">U.S. Owner Details</Label>
                  <Button variant="outline" size="sm" onClick={addUSOwner}>
                    <Users className="h-4 w-4 mr-2" />
                    Add Owner
                  </Button>
                </div>

                {answers.substantialUSOwners.map((owner, index) => (
                  <Card key={index} className="p-4 bg-muted/50">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-medium">Owner {index + 1}</Label>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => removeUSOwner(index)}
                          className="text-destructive"
                        >
                          Remove
                        </Button>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label className="text-xs">Full Legal Name</Label>
                          <Input 
                            value={owner.name}
                            onChange={(e) => updateUSOwner(index, 'name', e.target.value)}
                            placeholder="John Doe"
                          />
                        </div>
                        <div>
                          <Label className="text-xs">TIN/SSN</Label>
                          <Input 
                            value={owner.tin}
                            onChange={(e) => updateUSOwner(index, 'tin', e.target.value)}
                            placeholder="XXX-XX-XXXX"
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Address</Label>
                          <Input 
                            value={owner.address}
                            onChange={(e) => updateUSOwner(index, 'address', e.target.value)}
                            placeholder="123 Main St, City, State ZIP"
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Ownership %</Label>
                          <Input 
                            type="number"
                            min={0}
                            max={100}
                            value={owner.ownershipPercentage}
                            onChange={(e) => updateUSOwner(index, 'ownershipPercentage', parseInt(e.target.value) || 0)}
                          />
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}

                {answers.substantialUSOwners.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    Click "Add Owner" to add U.S. owner details
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Step 4: Review & Sign */}
        {currentStep === 3 && result && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Classification Result</h3>
              {getRiskBadge(result.riskLevel)}
            </div>

            <Card className="p-4 bg-muted/50">
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Chapter 4 Status:</span>
                  <span className="font-mono font-semibold">{result.chapter4Status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Withholding Rate:</span>
                  <span className="font-mono">{result.withholdingRate}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">UBO Disclosure Required:</span>
                  <span>{result.requiresUBODisclosure ? 'Yes' : 'No'}</span>
                </div>
              </div>
            </Card>

            {result.validationMessages.length > 0 && (
              <div className="space-y-2">
                <Label className="text-sm font-medium">Validation Notes</Label>
                <ul className="space-y-1">
                  {result.validationMessages.map((msg, i) => (
                    <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 mt-0.5 text-emerald-500 shrink-0" />
                      {msg}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.nextSteps.length > 0 && (
              <div className="space-y-2">
                <Label className="text-sm font-medium">Next Steps</Label>
                <ul className="space-y-1">
                  {result.nextSteps.map((step, i) => (
                    <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                      <ChevronRight className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                      {step}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Alert>
              <Shield className="h-4 w-4" />
              <AlertTitle>Electronic Signature</AlertTitle>
              <AlertDescription>
                By clicking "Sign & Submit", you certify under penalties of perjury that the information
                provided is true, correct, and complete. This electronic signature has the same legal
                effect as a handwritten signature.
              </AlertDescription>
            </Alert>
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-between pt-4 border-t">
          <Button 
            variant="outline" 
            onClick={currentStep === 0 ? onCancel : handleBack}
            disabled={isProcessing}
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            {currentStep === 0 ? 'Cancel' : 'Back'}
          </Button>
          
          {currentStep < 3 ? (
            <Button onClick={handleNext} disabled={isProcessing}>
              {isProcessing ? 'Processing...' : 'Continue'}
              <ChevronRight className="h-4 w-4 ml-2" />
            </Button>
          ) : (
            <Button onClick={handleSign} disabled={isProcessing} className="bg-emerald-600 hover:bg-emerald-700">
              {isProcessing ? 'Signing...' : 'Sign & Submit'}
              <CheckCircle2 className="h-4 w-4 ml-2" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
