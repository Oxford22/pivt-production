import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CreditCard } from "lucide-react";

interface DealPaymentsTabProps {
  dealId: string;
}

export function DealPaymentsTab({ dealId }: DealPaymentsTabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          Payments
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Payments management coming soon...</p>
      </CardContent>
    </Card>
  );
}
