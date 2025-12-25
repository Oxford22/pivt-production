import React from 'react';
import { AppLayout } from '@/components/AppLayout';
import { PalantirIntegrationPanel } from '@/components/palantir/PalantirIntegrationPanel';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Database, Link2, CheckCircle2, GitBranch } from 'lucide-react';

export default function PalantirIntegration() {
  const handleSyncComplete = (objects: any[]) => {
    console.log('Synced objects:', objects);
  };

  return (
    <AppLayout>
      <div className="p-6 space-y-6 bg-background min-h-screen">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-foreground">Palantir Foundry</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Connect and sync with your Palantir Foundry ontology
            </p>
          </div>
          <Badge variant="outline" className="gap-1.5 bg-white">
            <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
            Connected
          </Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Integration Panel */}
          <div className="lg:col-span-2">
            <PalantirIntegrationPanel onSyncComplete={handleSyncComplete} />
          </div>

          {/* Info Cards */}
          <div className="space-y-4">
            <Card className="border border-border bg-white shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2 text-foreground">
                  <Database className="h-4 w-4 text-muted-foreground" />
                  Data Sync
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-2">
                <p>Sync Palantir ontology objects directly to PIVT's graph visualization.</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Select object types to import</li>
                  <li>Automatic relationship mapping</li>
                  <li>Bi-directional sync support</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border border-border bg-white shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2 text-foreground">
                  <Link2 className="h-4 w-4 text-muted-foreground" />
                  Object Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-2">
                <p>Execute Palantir actions directly from PIVT.</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Approve, reject, escalate</li>
                  <li>Trigger automated workflows</li>
                  <li>Action audit logging</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border border-border bg-white shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2 text-foreground">
                  <GitBranch className="h-4 w-4 text-muted-foreground" />
                  Pipeline Builder
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-2">
                <p>Monitor and trigger Palantir data pipelines.</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>View pipeline status</li>
                  <li>Manual pipeline triggers</li>
                  <li>Run history tracking</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
