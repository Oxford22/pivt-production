import React, { useState } from 'react';
import { Bell, Mail, Check, Loader2 } from 'lucide-react';

interface SubscribeFormProps {
  onSubscribe?: (email: string) => Promise<void>;
}

export const SubscribeForm: React.FC<SubscribeFormProps> = ({ onSubscribe }) => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateEmail(email)) {
      setStatus('error');
      setErrorMessage('Please enter a valid email address');
      return;
    }

    setStatus('loading');
    setErrorMessage('');

    try {
      if (onSubscribe) {
        await onSubscribe(email);
      } else {
        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      setStatus('success');
      setEmail('');
    } catch (error) {
      setStatus('error');
      setErrorMessage('Failed to subscribe. Please try again.');
    }
  };

  return (
    <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-6 text-white">
      <div className="flex items-start gap-4">
        <div className="p-2 bg-white/10 rounded-lg">
          <Bell className="w-6 h-6" />
        </div>
        <div className="flex-1">
          <h2 className="text-lg font-semibold mb-1">Subscribe to Updates</h2>
          <p className="text-blue-100 text-sm mb-4">
            Get notified when there are incidents or scheduled maintenance.
          </p>
          
          {status === 'success' ? (
            <div className="flex items-center gap-2 bg-white/10 rounded-lg px-4 py-3">
              <Check className="w-5 h-5 text-green-300" />
              <span className="text-sm">
                You're subscribed! Check your email to confirm.
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="flex gap-3">
                <div className="relative flex-1">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-blue-300" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (status === 'error') setStatus('idle');
                    }}
                    placeholder="Enter your email"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white/10 border border-white/20 
                      text-white placeholder-blue-200 focus:outline-none focus:ring-2 focus:ring-white/50
                      disabled:opacity-50"
                    disabled={status === 'loading'}
                  />
                </div>
                <button 
                  type="submit"
                  disabled={status === 'loading' || !email}
                  className="px-6 py-2.5 bg-white text-blue-600 font-medium rounded-lg 
                    hover:bg-blue-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed
                    flex items-center gap-2"
                >
                  {status === 'loading' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Subscribing...
                    </>
                  ) : (
                    'Subscribe'
                  )}
                </button>
              </div>
              
              {status === 'error' && errorMessage && (
                <p className="text-red-200 text-sm">{errorMessage}</p>
              )}
            </form>
          )}
          
          <p className="text-xs text-blue-200 mt-3">
            We'll only send you status updates. Unsubscribe anytime.
          </p>
        </div>
      </div>
    </div>
  );
};

export default SubscribeForm;
