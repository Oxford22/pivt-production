import { useState } from "react";
import { motion } from "framer-motion";
import { Building2, Calendar, DollarSign, Percent, ChevronRight, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DealSetupData } from "./types";

interface DealSetupStepProps {
  data: DealSetupData;
  onUpdate: (data: Partial<DealSetupData>) => void;
  onNext: () => void;
}

export const DealSetupStep = ({ data, onUpdate, onNext }: DealSetupStepProps) => {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateAndProceed = () => {
    const newErrors: Record<string, string> = {};
    
    if (!data.dealName.trim()) newErrors.dealName = "Deal name is required";
    if (!data.purchasePrice || data.purchasePrice <= 0) newErrors.purchasePrice = "Purchase price is required";
    if (!data.buyerName.trim()) newErrors.buyerName = "Buyer name is required";
    if (!data.targetName.trim()) newErrors.targetName = "Target company is required";
    
    setErrors(newErrors);
    
    if (Object.keys(newErrors).length === 0) {
      onNext();
    }
  };

  const formatCurrency = (value: string) => {
    const num = value.replace(/[^0-9]/g, '');
    if (!num) return '';
    return new Intl.NumberFormat('en-US').format(parseInt(num));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="max-w-3xl mx-auto"
    >
      {/* Section Header */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 mb-6">
          <Briefcase className="h-8 w-8 text-primary" />
        </div>
        <h2 className="text-2xl font-light text-foreground mb-2">Deal Information</h2>
        <p className="text-muted-foreground">
          Enter the basic transaction details to get started
        </p>
      </div>

      {/* Form Card */}
      <div className="bg-card border border-border/50 rounded-2xl shadow-sm overflow-hidden">
        {/* Card Header */}
        <div className="px-8 py-5 border-b border-border/50 bg-muted/30">
          <h3 className="text-sm font-medium text-foreground uppercase tracking-wider">
            Transaction Details
          </h3>
        </div>

        {/* Form Body */}
        <div className="p-8 space-y-8">
          {/* Deal Name */}
          <div className="space-y-2">
            <Label htmlFor="dealName" className="text-sm font-medium text-foreground">
              Deal Name <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                id="dealName"
                value={data.dealName}
                onChange={(e) => onUpdate({ dealName: e.target.value })}
                placeholder="e.g., TechFlow Acquisition"
                className={`pl-12 h-12 text-base ${errors.dealName ? 'border-destructive' : ''}`}
              />
            </div>
            {errors.dealName && (
              <p className="text-sm text-destructive">{errors.dealName}</p>
            )}
          </div>

          {/* Transaction Type */}
          <div className="space-y-2">
            <Label htmlFor="transactionType" className="text-sm font-medium text-foreground">
              Transaction Type
            </Label>
            <Select 
              value={data.transactionType} 
              onValueChange={(value: any) => onUpdate({ transactionType: value })}
            >
              <SelectTrigger className="h-12 text-base">
                <SelectValue placeholder="Select transaction type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="stock_purchase">Stock Purchase</SelectItem>
                <SelectItem value="asset_purchase">Asset Purchase</SelectItem>
                <SelectItem value="merger">Merger</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Purchase Price */}
          <div className="space-y-2">
            <Label htmlFor="purchasePrice" className="text-sm font-medium text-foreground">
              Purchase Price <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                id="purchasePrice"
                value={data.purchasePrice ? formatCurrency(data.purchasePrice.toString()) : ''}
                onChange={(e) => {
                  const num = parseInt(e.target.value.replace(/[^0-9]/g, '')) || 0;
                  onUpdate({ purchasePrice: num });
                }}
                placeholder="0"
                className={`pl-12 h-12 text-base font-mono ${errors.purchasePrice ? 'border-destructive' : ''}`}
              />
            </div>
            {errors.purchasePrice && (
              <p className="text-sm text-destructive">{errors.purchasePrice}</p>
            )}
          </div>

          {/* Two Column Row */}
          <div className="grid sm:grid-cols-2 gap-6">
            {/* Expected Close Date */}
            <div className="space-y-2">
              <Label htmlFor="closeDate" className="text-sm font-medium text-foreground">
                Expected Close Date
              </Label>
              <div className="relative">
                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  id="closeDate"
                  type="date"
                  value={data.expectedCloseDate}
                  onChange={(e) => onUpdate({ expectedCloseDate: e.target.value })}
                  className="pl-12 h-12 text-base"
                />
              </div>
            </div>

            {/* Escrow Percentage */}
            <div className="space-y-2">
              <Label htmlFor="escrow" className="text-sm font-medium text-foreground">
                Escrow Holdback %
              </Label>
              <div className="relative">
                <Percent className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  id="escrow"
                  type="number"
                  min={0}
                  max={100}
                  value={data.escrowPercentage || ''}
                  onChange={(e) => onUpdate({ escrowPercentage: parseFloat(e.target.value) || 0 })}
                  placeholder="10"
                  className="pl-12 h-12 text-base"
                />
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-border/50 pt-8">
            <h4 className="text-sm font-medium text-foreground uppercase tracking-wider mb-6">
              Parties
            </h4>

            <div className="grid sm:grid-cols-2 gap-6">
              {/* Buyer */}
              <div className="space-y-2">
                <Label htmlFor="buyer" className="text-sm font-medium text-foreground">
                  Buyer Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="buyer"
                  value={data.buyerName}
                  onChange={(e) => onUpdate({ buyerName: e.target.value })}
                  placeholder="Acquiring company or entity"
                  className={`h-12 text-base ${errors.buyerName ? 'border-destructive' : ''}`}
                />
                {errors.buyerName && (
                  <p className="text-sm text-destructive">{errors.buyerName}</p>
                )}
              </div>

              {/* Target */}
              <div className="space-y-2">
                <Label htmlFor="target" className="text-sm font-medium text-foreground">
                  Target / Seller <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="target"
                  value={data.targetName}
                  onChange={(e) => onUpdate({ targetName: e.target.value })}
                  placeholder="Target company name"
                  className={`h-12 text-base ${errors.targetName ? 'border-destructive' : ''}`}
                />
                {errors.targetName && (
                  <p className="text-sm text-destructive">{errors.targetName}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Card Footer */}
        <div className="px-8 py-5 border-t border-border/50 bg-muted/20 flex justify-end">
          <Button 
            onClick={validateAndProceed}
            className="h-12 px-8 text-base font-medium"
          >
            Continue to Documents
            <ChevronRight className="ml-2 h-5 w-5" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
};
