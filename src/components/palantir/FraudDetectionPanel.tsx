import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Shield, AlertTriangle, AlertCircle, Info, Network, RefreshCw } from 'lucide-react';
import { usePalantirIntelligence } from '@/hooks/usePalantirIntelligence';

interface FraudDetectionPanelProps {
  dealId: string;
}

export function FraudDetectionPanel({ dealId }: FraudDetectionPanelProps) {
  const { fraudDetection, isLoading, runFraudDetection } = usePalantirIntelligence(dealId);
  const [showGraph, setShowGraph] = useState(false);

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'high': return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      case 'medium': return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      default: return <Info className="h-4 w-4 text-blue-500" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'high': return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
      case 'medium': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      default: return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
    }
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'high': return 'text-red-500';
      case 'medium': return 'text-yellow-500';
      default: return 'text-green-500';
    }
  };

  return (
    <Card className="border-border/40">
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-primary" />
          <CardTitle className="text-lg">Gotham Fraud Detection</CardTitle>
        </div>
        <div className="flex items-center gap-2">
          {fraudDetection && (
            <Badge variant="outline" className={getRiskColor(fraudDetection.riskLevel)}>
              Risk: {fraudDetection.riskScore}/100
            </Badge>
          )}
          <Button size="sm" onClick={() => runFraudDetection()} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            {isLoading ? 'Analyzing...' : 'Run Analysis'}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!fraudDetection ? (
          <div className="text-center py-8 text-muted-foreground">
            <Shield className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Click "Run Analysis" to detect fraud patterns and suspicious activity</p>
          </div>
        ) : (
          <>
            {/* Risk Score Overview */}
            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
              <div>
                <p className="text-sm text-muted-foreground">Overall Risk Score</p>
                <p className={`text-3xl font-bold ${getRiskColor(fraudDetection.riskLevel)}`}>
                  {fraudDetection.riskScore}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Risk Level</p>
                <Badge className={`${getSeverityColor(fraudDetection.riskLevel)} text-lg px-3 py-1`}>
                  {fraudDetection.riskLevel.toUpperCase()}
                </Badge>
              </div>
            </div>

            {/* Alerts */}
            {fraudDetection.alerts.length > 0 ? (
              <div className="space-y-3">
                <h4 className="font-medium flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  {fraudDetection.alerts.length} Alert{fraudDetection.alerts.length !== 1 ? 's' : ''} Detected
                </h4>
                {fraudDetection.alerts.map((alert, idx) => (
                  <Alert key={idx} className={getSeverityColor(alert.severity)}>
                    {getSeverityIcon(alert.severity)}
                    <AlertTitle className="flex items-center gap-2">
                      {alert.type.replace(/_/g, ' ').toUpperCase()}
                      <Badge variant="outline" className="text-xs">{alert.severity}</Badge>
                    </AlertTitle>
                    <AlertDescription className="mt-2">
                      <p>{alert.description}</p>
                      <p className="mt-1 text-sm opacity-80">
                        <strong>Affected:</strong> {alert.affectedParties.join(', ')}
                      </p>
                      <p className="mt-1 text-sm opacity-80">
                        <strong>Recommendation:</strong> {alert.recommendation}
                      </p>
                    </AlertDescription>
                  </Alert>
                ))}
              </div>
            ) : (
              <Alert className="bg-green-500/10 text-green-500 border-green-500/20">
                <Shield className="h-4 w-4" />
                <AlertTitle>No Fraud Alerts</AlertTitle>
                <AlertDescription>All recipients and transactions passed fraud screening.</AlertDescription>
              </Alert>
            )}

            {/* Entity Graph Toggle */}
            <div className="pt-4">
              <Button 
                variant="outline" 
                onClick={() => setShowGraph(!showGraph)}
                className="w-full"
              >
                <Network className="h-4 w-4 mr-2" />
                {showGraph ? 'Hide' : 'Show'} Entity Relationship Graph
              </Button>
              
              {showGraph && (
                <div className="mt-4 p-4 bg-muted/30 rounded-lg">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h5 className="text-sm font-medium mb-2">Entities ({fraudDetection.entities.length})</h5>
                      <div className="space-y-1 max-h-40 overflow-y-auto">
                        {fraudDetection.entities.map((e, idx) => (
                          <div key={idx} className="flex items-center gap-2 text-sm">
                            <Badge variant="secondary" className="text-xs">{e.type}</Badge>
                            <span className="truncate">{e.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h5 className="text-sm font-medium mb-2">Relationships ({fraudDetection.relationships.length})</h5>
                      <div className="space-y-1 max-h-40 overflow-y-auto">
                        {fraudDetection.relationships.slice(0, 10).map((r, idx) => (
                          <div key={idx} className="text-sm text-muted-foreground">
                            {r.type}: {r.amount ? `$${Number(r.amount).toLocaleString()}` : r.role || '→'}
                          </div>
                        ))}
                        {fraudDetection.relationships.length > 10 && (
                          <p className="text-xs text-muted-foreground">+{fraudDetection.relationships.length - 10} more</p>
                        )}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-4">
                    Analysis timestamp: {new Date(fraudDetection.analysisTimestamp).toLocaleString()}
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
