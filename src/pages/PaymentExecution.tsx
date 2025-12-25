import { CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useState } from "react";

export default function PaymentExecution() {
  const [isExecuting, setIsExecuting] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleExecute = () => {
    setIsExecuting(true);
    
    // Simulate progress
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 2;
      });
    }, 100);
  };

  if (isExecuting) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="min-h-[60vh] flex items-center justify-center">
          <Card className="border-border w-full">
            <CardContent className="p-12 text-center">
              {progress < 100 ? (
                <>
                  <div className="mb-6 flex justify-center">
                    <div className="h-16 w-16 bg-accent/10 rounded-full flex items-center justify-center">
                      <Loader2 className="h-8 w-8 text-accent animate-spin" />
                    </div>
                  </div>
                  <h2 className="text-2xl font-semibold text-foreground mb-2">
                    Disbursing funds
                  </h2>
                  <p className="text-muted-foreground mb-8">
                    Processing payments to 247 recipients
                  </p>
                  <div className="max-w-md mx-auto space-y-2">
                    <Progress value={progress} className="h-2" />
                    <p className="text-sm text-muted-foreground">{progress}% complete</p>
                  </div>
                </>
              ) : (
                <>
                  <div className="mb-6 flex justify-center">
                    <div className="h-16 w-16 bg-success/10 rounded-full flex items-center justify-center">
                      <CheckCircle2 className="h-8 w-8 text-success" />
                    </div>
                  </div>
                  <h2 className="text-2xl font-semibold text-foreground mb-2">
                    Disbursement complete
                  </h2>
                  <p className="text-muted-foreground mb-8">
                    All payments have been executed successfully
                  </p>
                  <div className="max-w-sm mx-auto space-y-3 text-left">
                    <div className="flex justify-between text-sm py-2 border-b border-border">
                      <span className="text-muted-foreground">Total disbursed</span>
                      <span className="font-semibold text-foreground">$50,000,000</span>
                    </div>
                    <div className="flex justify-between text-sm py-2 border-b border-border">
                      <span className="text-muted-foreground">Recipients</span>
                      <span className="font-semibold text-foreground">247</span>
                    </div>
                    <div className="flex justify-between text-sm py-2 border-b border-border">
                      <span className="text-muted-foreground">Successful</span>
                      <span className="font-semibold text-success">247</span>
                    </div>
                    <div className="flex justify-between text-sm py-2">
                      <span className="text-muted-foreground">Failed</span>
                      <span className="font-semibold text-foreground">0</span>
                    </div>
                  </div>
                  <Button className="mt-8 bg-accent hover:bg-accent/90" onClick={() => window.location.href = '/'}>
                    Return to Dashboard
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Page header */}
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground mb-2">Payment Execution</h1>
        <p className="text-muted-foreground">Execute disbursement to recipients</p>
      </div>

      {/* Deal summary */}
      <Card className="border-border mb-6">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Acme Corp Acquisition</CardTitle>
          <CardDescription>Ready for disbursement</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-6">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Total to disburse</p>
              <p className="text-2xl font-semibold text-foreground">$50,000,000</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Recipients</p>
              <p className="text-2xl font-semibold text-foreground">247</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Expected completion</p>
              <p className="text-2xl font-semibold text-foreground">~5 min</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Verification status */}
      <div className="bg-success/10 border border-success/20 rounded-lg p-4 mb-8">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-success">All verifications passed</p>
            <p className="text-sm text-success/80 mt-1">You can execute disbursement now</p>
          </div>
        </div>
      </div>

      {/* Recipient summary */}
      <Card className="border-border mb-8">
        <CardHeader>
          <CardTitle className="text-base font-semibold">Recipients Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[
              { name: "First National Bank", amount: "$7,000,000", status: "validated" },
              { name: "Regional Credit Union", amount: "$3,000,000", status: "validated" },
              { name: "Venture Partners LP", amount: "$10,000,000", status: "validated" },
              { name: "Growth Fund Inc", amount: "$5,000,000", status: "validated" },
              { name: "Common Shareholders (247)", amount: "$25,000,000", status: "validated" },
            ].map((recipient, i) => (
              <div key={i} className="flex items-center justify-between py-3 border-b border-border last:border-0">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  <span className="text-sm font-medium text-foreground">{recipient.name}</span>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-foreground">{recipient.amount}</p>
                  <p className="text-xs text-success">Bank validated</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Execute button */}
      <div className="flex justify-center">
        <Button 
          size="lg" 
          className="bg-accent hover:bg-accent/90 text-accent-foreground px-12"
          onClick={handleExecute}
        >
          Execute Disbursement
        </Button>
      </div>

      {/* Warning text */}
      <p className="text-center text-xs text-muted-foreground mt-4">
        This action will initiate wire transfers to all recipients
      </p>
    </div>
  );
}
