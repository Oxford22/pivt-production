import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Building2, 
  Landmark, 
  Wallet, 
  Loader2,
  Calendar,
  DollarSign,
  Users,
  FileText,
  Percent,
  TrendingUp
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

type ModuleType = "manda" | "credit" | "treasury";

interface UnifiedNewDealDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultModule?: ModuleType;
  onDealCreated?: () => void;
}

const moduleOptions = [
  {
    id: "manda" as ModuleType,
    label: "M&A",
    description: "Mergers & Acquisitions",
    icon: Building2,
    color: "from-blue-500 to-indigo-600",
    bgColor: "bg-blue-500/10",
    textColor: "text-blue-600",
    borderColor: "border-blue-500/30",
  },
  {
    id: "credit" as ModuleType,
    label: "Credit",
    description: "Private Credit",
    icon: Landmark,
    color: "from-purple-500 to-violet-600",
    bgColor: "bg-purple-500/10",
    textColor: "text-purple-600",
    borderColor: "border-purple-500/30",
  },
  {
    id: "treasury" as ModuleType,
    label: "Treasury",
    description: "Fund Operations",
    icon: Wallet,
    color: "from-emerald-500 to-teal-600",
    bgColor: "bg-emerald-500/10",
    textColor: "text-emerald-600",
    borderColor: "border-emerald-500/30",
  },
];

export function UnifiedNewDealDialog({
  open,
  onOpenChange,
  defaultModule = "manda",
  onDealCreated,
}: UnifiedNewDealDialogProps) {
  const navigate = useNavigate();
  const [selectedModule, setSelectedModule] = useState<ModuleType>(defaultModule);
  const [isCreating, setIsCreating] = useState(false);

  // M&A fields
  const [dealName, setDealName] = useState("");
  const [dealValue, setDealValue] = useState("");
  const [closingDate, setClosingDate] = useState("");

  // Credit fields
  const [borrowerName, setBorrowerName] = useState("");
  const [facilitySize, setFacilitySize] = useState("");
  const [rate, setRate] = useState("");
  const [maturity, setMaturity] = useState("");

  // Treasury fields
  const [fundName, setFundName] = useState("");
  const [vintage, setVintage] = useState(new Date().getFullYear().toString());
  const [totalCommitment, setTotalCommitment] = useState("");
  const [lpCount, setLpCount] = useState("");

  const resetForm = () => {
    setDealName("");
    setDealValue("");
    setClosingDate("");
    setBorrowerName("");
    setFacilitySize("");
    setRate("");
    setMaturity("");
    setFundName("");
    setVintage(new Date().getFullYear().toString());
    setTotalCommitment("");
    setLpCount("");
  };

  const handleCreate = async () => {
    setIsCreating(true);
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        toast.error('Please sign in to create a deal');
        navigate('/auth');
        return;
      }

      if (selectedModule === "manda") {
        if (!dealName || !dealValue) {
          toast.error("Please fill in deal name and value");
          setIsCreating(false);
          return;
        }

        const { error } = await supabase
          .from('deals')
          .insert({
            name: dealName,
            total_consideration: parseFloat(dealValue),
            closing_date: closingDate || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            status: 'setup',
            created_by: user.id,
            module_type: 'manda'
          });

        if (error) throw error;
        toast.success(`M&A Deal "${dealName}" created`);
        
      } else if (selectedModule === "credit") {
        if (!borrowerName || !facilitySize) {
          toast.error("Please fill in borrower name and facility size");
          setIsCreating(false);
          return;
        }

        const { error } = await supabase
          .from('credit_facilities')
          .insert({
            name: borrowerName,
            commitment: parseFloat(facilitySize),
            rate: rate || 'SOFR + 450bps',
            maturity: maturity || '7 years',
            status: 'active',
            borrower_name: borrowerName,
            created_by: user.id
          });

        if (error) throw error;
        toast.success(`Credit Facility "${borrowerName}" created`);
        
      } else if (selectedModule === "treasury") {
        if (!fundName || !totalCommitment) {
          toast.error("Please fill in fund name and commitment");
          setIsCreating(false);
          return;
        }

        const { error } = await supabase
          .from('treasury_funds')
          .insert({
            name: fundName,
            vintage: parseInt(vintage) || new Date().getFullYear(),
            total_commitment: parseFloat(totalCommitment),
            lp_count: parseInt(lpCount) || 0,
            status: 'Active',
            created_by: user.id
          });

        if (error) throw error;
        toast.success(`Fund "${fundName}" created`);
      }

      resetForm();
      onOpenChange(false);
      onDealCreated?.();
      
    } catch (error: any) {
      toast.error(error.message || 'Failed to create');
    } finally {
      setIsCreating(false);
    }
  };

  const selectedModuleInfo = moduleOptions.find(m => m.id === selectedModule);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px] p-0 gap-0 overflow-hidden">
        <DialogHeader className="p-6 pb-4">
          <DialogTitle className="text-xl font-semibold">Create New Deal</DialogTitle>
          <DialogDescription>
            Select a module and fill in the details
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 pb-4">
          {/* Module Selector */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            {moduleOptions.map((module) => {
              const Icon = module.icon;
              const isSelected = selectedModule === module.id;
              
              return (
                <button
                  key={module.id}
                  onClick={() => setSelectedModule(module.id)}
                  className={cn(
                    "relative p-4 rounded-xl border-2 transition-all duration-200 text-left",
                    isSelected
                      ? `${module.borderColor} ${module.bgColor}`
                      : "border-border hover:border-muted-foreground/30 bg-muted/30"
                  )}
                >
                  <div className={cn(
                    "w-10 h-10 rounded-lg flex items-center justify-center mb-3",
                    isSelected ? `bg-gradient-to-br ${module.color}` : "bg-muted"
                  )}>
                    <Icon className={cn("w-5 h-5", isSelected ? "text-white" : "text-muted-foreground")} />
                  </div>
                  <p className={cn(
                    "font-semibold text-sm",
                    isSelected ? module.textColor : "text-foreground"
                  )}>
                    {module.label}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {module.description}
                  </p>
                  {isSelected && (
                    <motion.div
                      layoutId="module-indicator"
                      className={`absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-gradient-to-br ${module.color}`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Dynamic Form Fields */}
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedModule}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              {selectedModule === "manda" && (
                <>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-muted-foreground" />
                      Deal Name
                    </Label>
                    <Input
                      placeholder="Project Acme Acquisition"
                      value={dealName}
                      onChange={(e) => setDealName(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-muted-foreground" />
                        Deal Value ($)
                      </Label>
                      <Input
                        type="number"
                        placeholder="100000000"
                        value={dealValue}
                        onChange={(e) => setDealValue(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-muted-foreground" />
                        Closing Date
                      </Label>
                      <Input
                        type="date"
                        value={closingDate}
                        onChange={(e) => setClosingDate(e.target.value)}
                      />
                    </div>
                  </div>
                </>
              )}

              {selectedModule === "credit" && (
                <>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-muted-foreground" />
                      Borrower Name
                    </Label>
                    <Input
                      placeholder="Acme Holdings LLC"
                      value={borrowerName}
                      onChange={(e) => setBorrowerName(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-muted-foreground" />
                        Facility Size ($)
                      </Label>
                      <Input
                        type="number"
                        placeholder="500000000"
                        value={facilitySize}
                        onChange={(e) => setFacilitySize(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <Percent className="w-4 h-4 text-muted-foreground" />
                        Rate
                      </Label>
                      <Input
                        placeholder="SOFR + 450bps"
                        value={rate}
                        onChange={(e) => setRate(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                      Maturity
                    </Label>
                    <Input
                      placeholder="7 years"
                      value={maturity}
                      onChange={(e) => setMaturity(e.target.value)}
                    />
                  </div>
                </>
              )}

              {selectedModule === "treasury" && (
                <>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Wallet className="w-4 h-4 text-muted-foreground" />
                      Fund Name
                    </Label>
                    <Input
                      placeholder="Growth Equity Fund IV"
                      value={fundName}
                      onChange={(e) => setFundName(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-muted-foreground" />
                        Vintage Year
                      </Label>
                      <Input
                        type="number"
                        placeholder="2024"
                        value={vintage}
                        onChange={(e) => setVintage(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-muted-foreground" />
                        LP Count
                      </Label>
                      <Input
                        type="number"
                        placeholder="24"
                        value={lpCount}
                        onChange={(e) => setLpCount(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-muted-foreground" />
                      Total Commitment ($)
                    </Label>
                    <Input
                      type="number"
                      placeholder="850000000"
                      value={totalCommitment}
                      onChange={(e) => setTotalCommitment(e.target.value)}
                    />
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 pt-4 border-t border-border bg-muted/30">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleCreate}
            disabled={isCreating}
            className={cn(
              "gap-2",
              selectedModuleInfo && `bg-gradient-to-r ${selectedModuleInfo.color} hover:opacity-90`
            )}
          >
            {isCreating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                Create {selectedModuleInfo?.label}
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
