import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Check, AlertCircle, Upload } from "lucide-react";
import { toast } from "sonner";

interface CapTableEntry {
  id: string;
  party_id: string;
  share_class: string;
  shares_owned: number;
  ownership_percentage: number | null;
  liquidation_preference_multiple: number | null;
  is_participating: boolean | null;
  seniority: number | null;
  parties?: { name: string } | null;
}

interface DealCapTableTabProps {
  dealId: string;
}

export function DealCapTableTab({ dealId }: DealCapTableTabProps) {
  const [entries, setEntries] = useState<CapTableEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingCell, setEditingCell] = useState<{ id: string; field: string } | null>(null);
  const [editValue, setEditValue] = useState("");

  const fetchEntries = async () => {
    try {
      const { data, error } = await supabase
        .from("cap_table_entries")
        .select("*, parties(name)")
        .eq("deal_id", dealId)
        .order("seniority", { ascending: true });

      if (error) throw error;
      setEntries(data || []);
    } catch (error) {
      console.error("Error fetching cap table:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, [dealId]);

  const handleCellClick = (id: string, field: string, value: string | number | null) => {
    setEditingCell({ id, field });
    setEditValue(String(value ?? ""));
  };

  const handleCellBlur = async () => {
    if (!editingCell) return;

    try {
      const { id, field } = editingCell;
      let updateValue: number | boolean | string = editValue;

      // Type conversion based on field
      if (["shares_owned", "ownership_percentage", "liquidation_preference_multiple", "seniority"].includes(field)) {
        updateValue = parseFloat(editValue) || 0;
      } else if (field === "is_participating") {
        updateValue = editValue === "true";
      }

      const { error } = await supabase
        .from("cap_table_entries")
        .update({ [field]: updateValue })
        .eq("id", id);

      if (error) throw error;

      setEntries((prev) =>
        prev.map((entry) =>
          entry.id === id ? { ...entry, [field]: updateValue } : entry
        )
      );
    } catch (error) {
      console.error("Error updating cap table:", error);
      toast.error("Failed to update");
    } finally {
      setEditingCell(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleCellBlur();
    } else if (e.key === "Escape") {
      setEditingCell(null);
    }
  };

  const validateCapTable = () => {
    const totalOwnership = entries.reduce(
      (sum, entry) => sum + (entry.ownership_percentage || 0),
      0
    );

    if (Math.abs(totalOwnership - 100) > 0.01) {
      toast.error(`Ownership percentages sum to ${totalOwnership.toFixed(2)}%, not 100%`);
      return;
    }

    toast.success("Cap table validated successfully!");
  };

  const totalOwnership = entries.reduce(
    (sum, entry) => sum + (entry.ownership_percentage || 0),
    0
  );

  const totalShares = entries.reduce((sum, entry) => sum + entry.shares_owned, 0);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-10 w-28" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Cap Table ({entries.length} entries)</h3>
        <div className="flex items-center gap-2">
          <Button variant="outline">
            <Upload className="h-4 w-4 mr-2" />
            Import from Document
          </Button>
          <Button variant="outline" onClick={validateCapTable}>
            <Check className="h-4 w-4 mr-2" />
            Validate
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Entry
          </Button>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="text-center py-12 border rounded-lg bg-muted/20">
          <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No cap table entries</h3>
          <p className="text-muted-foreground mb-4">Import from a document or add entries manually</p>
          <div className="flex items-center justify-center gap-2">
            <Button variant="outline">
              <Upload className="h-4 w-4 mr-2" />
              Import from Document
            </Button>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Entry
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Party</TableHead>
                  <TableHead>Share Class</TableHead>
                  <TableHead className="text-right">Shares</TableHead>
                  <TableHead className="text-right">Ownership %</TableHead>
                  <TableHead className="text-right">Preference</TableHead>
                  <TableHead className="text-center">Participating</TableHead>
                  <TableHead className="text-right">Seniority</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="font-medium">
                      {entry.parties?.name || "Unknown"}
                    </TableCell>
                    <TableCell
                      className="cursor-pointer hover:bg-muted"
                      onClick={() => handleCellClick(entry.id, "share_class", entry.share_class)}
                    >
                      {editingCell?.id === entry.id && editingCell.field === "share_class" ? (
                        <Input
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onBlur={handleCellBlur}
                          onKeyDown={handleKeyDown}
                          className="h-7 w-24"
                          autoFocus
                        />
                      ) : (
                        entry.share_class
                      )}
                    </TableCell>
                    <TableCell
                      className="text-right font-mono cursor-pointer hover:bg-muted"
                      onClick={() => handleCellClick(entry.id, "shares_owned", entry.shares_owned)}
                    >
                      {editingCell?.id === entry.id && editingCell.field === "shares_owned" ? (
                        <Input
                          type="number"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onBlur={handleCellBlur}
                          onKeyDown={handleKeyDown}
                          className="h-7 w-24 text-right"
                          autoFocus
                        />
                      ) : (
                        entry.shares_owned.toLocaleString()
                      )}
                    </TableCell>
                    <TableCell
                      className="text-right font-mono cursor-pointer hover:bg-muted"
                      onClick={() =>
                        handleCellClick(entry.id, "ownership_percentage", entry.ownership_percentage)
                      }
                    >
                      {editingCell?.id === entry.id && editingCell.field === "ownership_percentage" ? (
                        <Input
                          type="number"
                          step="0.01"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onBlur={handleCellBlur}
                          onKeyDown={handleKeyDown}
                          className="h-7 w-20 text-right"
                          autoFocus
                        />
                      ) : (
                        `${(entry.ownership_percentage || 0).toFixed(2)}%`
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {entry.liquidation_preference_multiple || 1}x
                    </TableCell>
                    <TableCell className="text-center">
                      {entry.is_participating ? "Yes" : "No"}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {entry.seniority || 1}
                    </TableCell>
                  </TableRow>
                ))}
                {/* Totals Row */}
                <TableRow className="bg-muted/50 font-semibold">
                  <TableCell>Total</TableCell>
                  <TableCell></TableCell>
                  <TableCell className="text-right font-mono">
                    {totalShares.toLocaleString()}
                  </TableCell>
                  <TableCell
                    className={`text-right font-mono ${
                      Math.abs(totalOwnership - 100) > 0.01 ? "text-destructive" : "text-success"
                    }`}
                  >
                    {totalOwnership.toFixed(2)}%
                  </TableCell>
                  <TableCell></TableCell>
                  <TableCell></TableCell>
                  <TableCell></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>

          {Math.abs(totalOwnership - 100) > 0.01 && (
            <div className="flex items-center gap-2 text-destructive text-sm">
              <AlertCircle className="h-4 w-4" />
              Ownership percentages should sum to 100% (currently {totalOwnership.toFixed(2)}%)
            </div>
          )}
        </>
      )}
    </div>
  );
}
