/**
 * Protected Route Wrapper
 * Redirects unauthenticated users to sign in for Palantir-protected routes
 */

import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { usePalantirAuth } from '@/hooks/usePalantirAuth';

interface ProtectedRouteProps {
  children: ReactNode;
  /** If true, requires Palantir authentication. If false, only requires config */
  requireAuth?: boolean;
  /** Fallback path to redirect to if not authenticated */
  redirectTo?: string;
}

export function ProtectedRoute({ 
  children, 
  requireAuth = true,
  redirectTo = '/auth' 
}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, isConfigured, signIn } = usePalantirAuth();
  const location = useLocation();

  // Show loading state while checking auth
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Checking authentication...</p>
        </div>
      </div>
    );
  }

  // If Palantir is not configured, show a message
  if (requireAuth && !isConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center max-w-md p-6">
          <h2 className="text-2xl font-bold mb-4">Palantir Not Configured</h2>
          <p className="text-muted-foreground mb-4">
            This feature requires Palantir Foundry integration. Please configure the following environment variables:
          </p>
          <ul className="text-left text-sm text-muted-foreground list-disc list-inside mb-4">
            <li>VITE_PALANTIR_FOUNDRY_URL</li>
            <li>VITE_PALANTIR_CLIENT_ID</li>
            <li>VITE_PALANTIR_ONTOLOGY_RID</li>
          </ul>
        </div>
      </div>
    );
  }

  // If not authenticated, redirect to sign in
  if (requireAuth && !isAuthenticated) {
    // Store the intended destination for post-login redirect
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center max-w-md p-6">
          <h2 className="text-2xl font-bold mb-4">Authentication Required</h2>
          <p className="text-muted-foreground mb-6">
            Please sign in with Palantir Foundry to access this page.
          </p>
          <button
            onClick={signIn}
            className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
          >
            Sign in with Palantir
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export default ProtectedRoute;
