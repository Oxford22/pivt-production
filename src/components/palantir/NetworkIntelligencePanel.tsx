import React, { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { usePalantirDeepIntegration } from '@/hooks/usePalantirDeepIntegration';
import { Network, AlertTriangle, Users, RefreshCw, Zap } from 'lucide-react';

export function NetworkIntelligencePanel() {
  const {
    isLoading,
    networkAnalysis,
    analyzeNetwork
  } = usePalantirDeepIntegration();

  useEffect(() => {
    analyzeNetwork();
  }, [analyzeNetwork]);

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <Badge className="bg-red-500/10 text-red-600 border-red-500/20">Critical</Badge>;
      case 'high':
        return <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20">High</Badge>;
      case 'medium':
        return <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">Medium</Badge>;
      default:
        return <Badge variant="outline">Low</Badge>;
    }
  };

  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Network className="h-4 w-4 text-primary" />
            Network Intelligence
          </CardTitle>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => analyzeNetwork()}
            disabled={isLoading}
          >
            <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {networkAnalysis ? (
          <>
            {/* Stats */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/10 text-center">
                <p className="text-2xl font-semibold text-primary">{networkAnalysis.totalEntities}</p>
                <p className="text-xs text-muted-foreground">Entities</p>
              </div>
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/10 text-center">
                <p className="text-2xl font-semibold text-primary">{networkAnalysis.totalConnections}</p>
                <p className="text-xs text-muted-foreground">Connections</p>
              </div>
            </div>

            {/* Suspicious Patterns */}
            {networkAnalysis.suspiciousPatterns.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  Suspicious Patterns ({networkAnalysis.suspiciousPatterns.length})
                </p>
                <div className="space-y-2">
                  {networkAnalysis.suspiciousPatterns.map((pattern, index) => (
                    <div key={index} className="p-2 rounded-lg bg-red-500/5 border border-red-500/20">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">{pattern.pattern}</span>
                        {getSeverityBadge(pattern.severity)}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {pattern.entities.length} entities involved
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Hubs */}
            {networkAnalysis.hubs.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  High-Connection Entities
                </p>
                <div className="space-y-1">
                  {networkAnalysis.hubs.slice(0, 5).map((hub, index) => (
                    <div key={hub.id} className="flex items-center justify-between p-2 rounded-lg bg-background/50 border border-border/50 text-sm">
                      <div className="flex items-center gap-2">
                        <Users className="h-3 w-3 text-muted-foreground" />
                        <span>{hub.name}</span>
                        <Badge variant="outline" className="text-xs">{hub.type}</Badge>
                      </div>
                      <span className="text-muted-foreground">{hub.connections} connections</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Clusters */}
            {networkAnalysis.clusters.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                  <Network className="h-3 w-3" />
                  Entity Clusters ({networkAnalysis.clusters.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {networkAnalysis.clusters.slice(0, 6).map((cluster) => (
                    <Badge key={cluster.id} variant="outline" className="text-xs">
                      {cluster.entities.length} entities
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-8 text-sm text-muted-foreground">
            {isLoading ? 'Analyzing entity network...' : 'Run analysis to view network intelligence'}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
