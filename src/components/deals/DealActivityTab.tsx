import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity } from "lucide-react";

interface DealActivityTabProps {
  dealId: string;
}

export function DealActivityTab({ dealId }: DealActivityTabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Activity Log
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Activity log coming soon...</p>
      </CardContent>
    </Card>
  );
}
