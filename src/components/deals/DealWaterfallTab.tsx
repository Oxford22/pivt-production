import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calculator } from "lucide-react";

interface DealWaterfallTabProps {
  dealId: string;
}

export function DealWaterfallTab({ dealId }: DealWaterfallTabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calculator className="h-5 w-5" />
          Waterfall Calculator
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Waterfall calculation coming soon...</p>
      </CardContent>
    </Card>
  );
}
