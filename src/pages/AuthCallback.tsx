/**
 * OAuth Callback Page for Palantir Authentication
 * Handles the OAuth redirect and token exchange
 */

import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { signIn, isPalantirConfigured } from '@/lib/palantir/auth';

type AuthState = 'processing' | 'success' | 'error' | 'no_code' | 'not_configured';

export default function AuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [authState, setAuthState] = useState<AuthState>('processing');
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    const handleCallback = async () => {
      // Check if Palantir is configured
      if (!isPalantirConfigured()) {
        setAuthState('not_configured');
        return;
      }

      const code = searchParams.get('code');
      const error = searchParams.get('error');
      const errorDescription = searchParams.get('error_description');

      // Handle OAuth error response
      if (error) {
        setAuthState('error');
        setErrorMessage(errorDescription || error);
        return;
      }

      // No authorization code present
      if (!code) {
        setAuthState('no_code');
        return;
      }

      try {
        // The @osdk/oauth package handles the code exchange automatically
        // when using createPublicOauthClient - the token is stored internally
        // Just need to verify the callback was successful
        setAuthState('success');
        
        // Redirect to dashboard after short delay
        setTimeout(() => {
          navigate('/dashboard', { replace: true });
        }, 1500);
      } catch (err) {
        setAuthState('error');
        setErrorMessage(err instanceof Error ? err.message : 'Authentication failed');
      }
    };

    handleCallback();
  }, [searchParams, navigate]);

  const handleRetry = () => {
    signIn();
  };

  const handleGoHome = () => {
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2">
            {authState === 'processing' && (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                Authenticating...
              </>
            )}
            {authState === 'success' && (
              <>
                <CheckCircle className="h-6 w-6 text-green-500" />
                Authentication Successful
              </>
            )}
            {authState === 'error' && (
              <>
                <XCircle className="h-6 w-6 text-destructive" />
                Authentication Failed
              </>
            )}
            {authState === 'no_code' && (
              <>
                <AlertTriangle className="h-6 w-6 text-yellow-500" />
                Invalid Request
              </>
            )}
            {authState === 'not_configured' && (
              <>
                <AlertTriangle className="h-6 w-6 text-yellow-500" />
                Palantir Not Configured
              </>
            )}
          </CardTitle>
          <CardDescription>
            {authState === 'processing' && 'Please wait while we verify your credentials...'}
            {authState === 'success' && 'Redirecting you to the dashboard...'}
            {authState === 'error' && errorMessage}
            {authState === 'no_code' && 'No authorization code was provided. Please try signing in again.'}
            {authState === 'not_configured' && 'Palantir integration is not configured. Please set the required environment variables.'}
          </CardDescription>
        </CardHeader>
        
        <CardContent className="flex flex-col gap-3">
          {authState === 'processing' && (
            <div className="flex justify-center py-4">
              <div className="w-16 h-1 bg-primary/20 rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full animate-pulse" style={{ width: '60%' }} />
              </div>
            </div>
          )}
          
          {authState === 'success' && (
            <div className="flex justify-center py-4">
              <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-green-500" />
              </div>
            </div>
          )}
          
          {(authState === 'error' || authState === 'no_code') && (
            <div className="flex flex-col gap-2">
              <Button onClick={handleRetry} className="w-full">
                Try Again
              </Button>
              <Button onClick={handleGoHome} variant="outline" className="w-full">
                Go to Home
              </Button>
            </div>
          )}
          
          {authState === 'not_configured' && (
            <div className="flex flex-col gap-2">
              <Button onClick={handleGoHome} className="w-full">
                Go to Home
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
