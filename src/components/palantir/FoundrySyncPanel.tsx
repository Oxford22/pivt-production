import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Cloud, Check, RefreshCw, Database, Users, FileText, Coins } from 'lucide-react';
import { usePalantirIntelligence } from '@/hooks/usePalantirIntelligence';

interface FoundrySyncPanelProps {
  dealId: string;
}

export function FoundrySyncPanel({ dealId }: FoundrySyncPanelProps) {
  const { ontologySync, isLoading, syncToFoundry } = usePalantirIntelligence(dealId);

  const getObjectCount = (type: string) => {
    if (!ontologySync?.ontologyObjects) return 0;
    const obj = ontologySync.ontologyObjects[type];
    if (Array.isArray(obj)) return obj.length;
    if (obj) return 1;
    return 0;
  };

  return (
    <Card className="border-border/40">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Cloud className="h-5 w-5" />
            Palantir Foundry Sync
          </CardTitle>
          <Button size="sm" onClick={() => syncToFoundry()} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            {ontologySync ? 'Re-sync' : 'Sync to Foundry'}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {ontologySync ? (
          <div className="space-y-4">
            {/* Sync Status */}
            <div className="flex items-center gap-3 p-4 bg-green-500/10 rounded-lg border border-green-500/20">
              <Check className="h-5 w-5 text-green-500" />
              <div>
                <p className="font-medium text-green-500">Sync Successful</p>
                <p className="text-sm text-muted-foreground">
                  {ontologySync.objectsSynced} objects synced at {new Date(ontologySync.timestamp).toLocaleString()}
                </p>
              </div>
            </div>

            {/* Ontology Objects */}
            <div>
              <h4 className="text-sm font-medium mb-3">Ontology Objects</h4>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                  <Database className="h-4 w-4 text-primary" />
                  <span className="text-sm">Deal</span>
                  <Badge variant="secondary" className="ml-auto">{getObjectCount('deal')}</Badge>
                </div>
                <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                  <Users className="h-4 w-4 text-primary" />
                  <span className="text-sm">Recipients</span>
                  <Badge variant="secondary" className="ml-auto">{getObjectCount('recipients')}</Badge>
                </div>
                <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                  <Users className="h-4 w-4 text-primary" />
                  <span className="text-sm">Parties</span>
                  <Badge variant="secondary" className="ml-auto">{getObjectCount('parties')}</Badge>
                </div>
                <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                  <Coins className="h-4 w-4 text-primary" />
                  <span className="text-sm">Seller Notes</span>
                  <Badge variant="secondary" className="ml-auto">{getObjectCount('sellerNotes')}</Badge>
                </div>
              </div>
            </div>

            {/* Object Details */}
            {ontologySync.ontologyObjects?.deal && (
              <div className="p-4 border rounded-lg">
                <h4 className="text-sm font-medium mb-2">Deal Object Properties</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {Object.entries(ontologySync.ontologyObjects.deal.properties || {}).map(([key, value]) => (
                    <div key={key} className="flex justify-between">
                      <span className="text-muted-foreground">{key}:</span>
                      <span className="font-medium truncate max-w-[150px]">
                        {typeof value === 'number' 
                          ? value >= 1000 ? `$${(value / 1e6).toFixed(1)}M` : value
                          : String(value)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <Cloud className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Sync deal data to Palantir Foundry ontology</p>
            <p className="text-sm mt-2">Creates Deal, Recipient, Party, and Seller Note objects with relationships</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
