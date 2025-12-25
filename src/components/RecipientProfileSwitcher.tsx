import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Users } from "lucide-react";

interface Recipient {
  id: string;
  full_name: string;
  email: string;
  deal: {
    name: string;
  };
}

interface RecipientProfileSwitcherProps {
  onRecipientChange: (recipientId: string) => void;
  selectedRecipientId?: string;
}

export function RecipientProfileSwitcher({
  onRecipientChange,
  selectedRecipientId,
}: RecipientProfileSwitcherProps) {
  const [recipients, setRecipients] = useState<Recipient[]>([]);

  useEffect(() => {
    fetchRecipients();
  }, []);

  const fetchRecipients = async () => {
    const { data } = await supabase
      .from("recipients")
      .select(
        `
        id,
        full_name,
        email,
        deal:deals (
          name
        )
      `
      )
      .order("full_name");

    if (data) {
      setRecipients(data as any);
    }
  };

  return (
    <div className="flex items-center gap-3 p-4 bg-accent/5 border border-border rounded-lg">
      <Users className="h-5 w-5 text-muted-foreground" />
      <div className="flex-1">
        <Label htmlFor="profile-switcher" className="text-sm text-muted-foreground mb-1.5 block">
          Demo Mode - View as Recipient
        </Label>
        <Select
          value={selectedRecipientId}
          onValueChange={onRecipientChange}
        >
          <SelectTrigger id="profile-switcher" className="w-full">
            <SelectValue placeholder="Select a recipient profile..." />
          </SelectTrigger>
          <SelectContent>
            {recipients.map((recipient) => (
              <SelectItem key={recipient.id} value={recipient.id}>
                <div className="flex flex-col">
                  <span className="font-medium">{recipient.full_name}</span>
                  <span className="text-xs text-muted-foreground">
                    {recipient.email} • {recipient.deal.name}
                  </span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
