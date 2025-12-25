import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { Upload, FileSpreadsheet, ArrowRight, ArrowLeft, Plus, Trash2, Check, AlertCircle, Loader2, AlertTriangle } from "lucide-react";
import type { CapTableEntry } from "@/pages/trial/TrialWizard";
import { cn } from "@/lib/utils";
import { parseFile, type ParseResult } from "@/lib/data-ingestion/excelParser";

const ENTRY_TYPES = [
  { value: "founder", label: "Founder" },
  { value: "investor", label: "Investor" },
  { value: "employee", label: "Employee" },
  { value: "advisor", label: "Advisor" },
  { value: "entity", label: "Entity" },
];

interface TrialCapTableUploadProps {
  initialEntries: CapTableEntry[];
  onComplete: (entries: CapTableEntry[]) => void;
  onBack: () => void;
}

export function TrialCapTableUpload({ initialEntries, onComplete, onBack }: TrialCapTableUploadProps) {
  const [entries, setEntries] = useState<CapTableEntry[]>(initialEntries);
  const [parsing, setParsing] = useState(false);
  const [parseSteps, setParseSteps] = useState<string[]>([]);
  const [parseWarnings, setParseWarnings] = useState<string[]>([]);
  const [showManual, setShowManual] = useState(initialEntries.length > 0);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    
    const file = acceptedFiles[0];
    setParsing(true);
    setParseSteps([]);
    setParseWarnings([]);
    
    // Show parsing steps
    const steps = [
      "Reading file...",
      "Analyzing structure...",
      "Identifying shareholders...",
      "Extracting share classes...",
      "Calculating ownership...",
    ];
    
    for (let i = 0; i < steps.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 400));
      setParseSteps(prev => [...prev, steps[i]]);
    }
    
    try {
      // Use the new Excel parser
      const result: ParseResult = await parseFile(file);
      
      if (result.errors.length > 0) {
        throw new Error(result.errors[0]);
      }
      
      if (result.capTable.length === 0) {
        throw new Error("Could not parse any cap table entries from file. Please check the file format.");
      }
      
      // Convert parsed entries to CapTableEntry format
      const parsed: CapTableEntry[] = result.capTable.map((entry, idx) => ({
        id: entry.id || `parsed-${idx}`,
        name: entry.name,
        type: entry.type,
        shareClass: entry.shareClass,
        shares: entry.shares,
        vestedOptions: entry.vestedOptions,
        unvestedOptions: entry.unvestedOptions,
        ownershipPercent: entry.ownershipPercent,
        status: entry.status === 'verified' ? 'verified' : 'needs_review',
      }));
      
      setEntries(parsed);
      setParseWarnings(result.warnings);
      setShowManual(true);
      toast.success(`Parsed ${parsed.length} entries from ${result.metadata.sheetsFound.length} sheet(s)`);
    } catch (error: any) {
      toast.error(error.message || "Failed to parse file");
    } finally {
      setParsing(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "text/csv": [".csv"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
      "application/vnd.ms-excel": [".xls"],
    },
    maxFiles: 1,
  });

  const addEntry = () => {
    setEntries([
      ...entries,
      {
        id: `manual-${Date.now()}`,
        name: "",
        type: "founder",
        shareClass: "Common",
        shares: 0,
        vestedOptions: 0,
        unvestedOptions: 0,
        ownershipPercent: 0,
        status: "needs_review",
      },
    ]);
  };

  const updateEntry = (id: string, field: keyof CapTableEntry, value: any) => {
    setEntries(entries.map(e => e.id === id ? { ...e, [field]: value } : e));
  };

  const removeEntry = (id: string) => {
    setEntries(entries.filter(e => e.id !== id));
  };

  const recalculateOwnership = () => {
    const totalShares = entries.reduce((sum, e) => sum + e.shares, 0);
    if (totalShares > 0) {
      setEntries(entries.map(e => ({
        ...e,
        ownershipPercent: (e.shares / totalShares) * 100,
      })));
      toast.success("Ownership percentages recalculated");
    }
  };

  const handleContinue = () => {
    if (entries.length === 0) {
      toast.error("Please add at least one cap table entry");
      return;
    }
    
    const invalidEntries = entries.filter(e => !e.name || e.shares <= 0);
    if (invalidEntries.length > 0) {
      toast.error("Please fill in all required fields (name and shares)");
      return;
    }
    
    onComplete(entries);
  };

  if (!showManual) {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <h2 className="text-2xl font-semibold">Upload Cap Table</h2>
          <p className="text-muted-foreground mt-2">
            Upload your cap table spreadsheet and we'll parse it automatically
          </p>
        </div>

        <div
          {...getRootProps()}
          className={cn(
            "border-2 border-dashed rounded-xl p-12 text-center transition-all cursor-pointer",
            isDragActive ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-muted-foreground/50"
          )}
        >
          <input {...getInputProps()} />
          
          {parsing ? (
            <div className="space-y-4">
              <Loader2 className="h-12 w-12 mx-auto text-primary animate-spin" />
              <div className="space-y-2">
                {parseSteps.map((step, i) => (
                  <div key={i} className="flex items-center justify-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-green-500" />
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <FileSpreadsheet className="h-12 w-12 mx-auto text-muted-foreground" />
              <div>
                <p className="font-medium">
                  {isDragActive ? "Drop the file here" : "Drag & drop your cap table"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  or click to browse
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Badge variant="outline">.xlsx</Badge>
                <Badge variant="outline">.xls</Badge>
                <Badge variant="outline">.csv</Badge>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="flex-1 h-px bg-border" />
          <span className="text-sm text-muted-foreground">or</span>
          <div className="flex-1 h-px bg-border" />
        </div>

        <Button
          variant="outline"
          className="w-full"
          onClick={() => setShowManual(true)}
        >
          Enter manually
        </Button>

        <div className="flex justify-between pt-4">
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Review Cap Table</h2>
          <p className="text-muted-foreground mt-1">
            {entries.length} entries • Verify and edit as needed
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={recalculateOwnership}>
            Recalculate %
          </Button>
          <Button variant="outline" size="sm" onClick={addEntry}>
            <Plus className="h-4 w-4 mr-1" />
            Add Row
          </Button>
        </div>
      </div>

      {parseWarnings.length > 0 && (
        <Alert className="bg-amber-500/10 border-amber-500/30">
          <AlertTriangle className="h-4 w-4 text-amber-500" />
          <AlertDescription className="text-amber-200/80">
            <ul className="list-disc list-inside space-y-1">
              {parseWarnings.map((warning, i) => (
                <li key={i}>{warning}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[200px]">Name</TableHead>
              <TableHead className="w-[120px]">Type</TableHead>
              <TableHead className="w-[120px]">Share Class</TableHead>
              <TableHead className="w-[120px] text-right">Shares</TableHead>
              <TableHead className="w-[100px] text-right">Ownership %</TableHead>
              <TableHead className="w-[80px]">Status</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell>
                  <Input
                    value={entry.name}
                    onChange={(e) => updateEntry(entry.id, "name", e.target.value)}
                    placeholder="Shareholder name"
                    className="h-8"
                  />
                </TableCell>
                <TableCell>
                  <Select
                    value={entry.type}
                    onValueChange={(value) => updateEntry(entry.id, "type", value)}
                  >
                    <SelectTrigger className="h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ENTRY_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  <Input
                    value={entry.shareClass}
                    onChange={(e) => updateEntry(entry.id, "shareClass", e.target.value)}
                    placeholder="Common"
                    className="h-8"
                  />
                </TableCell>
                <TableCell>
                  <Input
                    type="number"
                    value={entry.shares || ""}
                    onChange={(e) => updateEntry(entry.id, "shares", parseInt(e.target.value) || 0)}
                    className="h-8 text-right"
                  />
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {entry.ownershipPercent.toFixed(2)}%
                </TableCell>
                <TableCell>
                  <Badge
                    variant={entry.status === "verified" ? "default" : "secondary"}
                    className="text-xs"
                  >
                    {entry.status === "verified" ? "Verified" : "Review"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                    onClick={() => removeEntry(entry.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Total: {entries.reduce((sum, e) => sum + e.shares, 0).toLocaleString()} shares
        </span>
        <span>
          {entries.filter(e => e.status === "verified").length} of {entries.length} verified
        </span>
      </div>

      <div className="flex justify-between pt-4">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <Button onClick={handleContinue}>
          Continue
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}
