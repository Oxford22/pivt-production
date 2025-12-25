import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Command, Search, Loader2, ArrowRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface CommandResult {
  type: "navigation" | "action" | "info";
  title: string;
  description?: string;
  path?: string;
  action?: () => void;
}

export function CommandBar() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<CommandResult[]>([]);
  const navigate = useNavigate();

  // Open with ⌘K or Ctrl+K
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  // Reset on close
  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults([]);
    }
  }, [open]);

  const processCommand = useCallback(async (input: string) => {
    if (!input.trim()) {
      setResults([]);
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("command-processor", {
        body: { query: input },
      });

      if (error) throw error;

      if (data?.results) {
        setResults(data.results);
      }
    } catch (error) {
      console.error("Command processing error:", error);
      toast.error("Failed to process command");
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (query) {
        processCommand(query);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, processCommand]);

  const handleSelect = (result: CommandResult) => {
    if (result.path) {
      navigate(result.path);
    } else if (result.action) {
      result.action();
    }
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl p-0 gap-0 overflow-hidden border-border/40">
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border/40">
          <Search className="w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Type a command or search..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0 text-sm h-auto p-0"
            autoFocus
          />
          {loading && <Loader2 className="w-4 h-4 text-muted-foreground animate-spin" />}
        </div>

        {/* Results */}
        <div className="max-h-96 overflow-y-auto">
          {results.length === 0 && query && !loading && (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">
              No results found
            </div>
          )}

          {results.length === 0 && !query && (
            <div className="px-4 py-8 space-y-4">
              <div className="text-xs text-muted-foreground uppercase tracking-wider">
                Try asking:
              </div>
              <div className="space-y-1 text-sm text-muted-foreground">
                <div>"Show me pending KYC reviews"</div>
                <div>"Create waterfall for Deal-142"</div>
                <div>"Export audit trail for last month"</div>
                <div>"Check liquidity metrics"</div>
              </div>
            </div>
          )}

          {results.map((result, idx) => (
            <button
              key={idx}
              onClick={() => handleSelect(result)}
              className="w-full px-4 py-3 flex items-start gap-3 hover:bg-muted/50 transition-colors text-left group"
            >
              <div className="flex-1">
                <div className="text-sm font-medium text-foreground group-hover:text-accent transition-colors">
                  {result.title}
                </div>
                {result.description && (
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {result.description}
                  </div>
                )}
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity mt-0.5" />
            </button>
          ))}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-border/40 flex items-center justify-between text-xs text-muted-foreground bg-muted/20">
          <div className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 bg-background border border-border/40 rounded text-[10px] font-mono">
              ⌘K
            </kbd>
            <span>to open</span>
          </div>
          <div className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 bg-background border border-border/40 rounded text-[10px] font-mono">
              ESC
            </kbd>
            <span>to close</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
