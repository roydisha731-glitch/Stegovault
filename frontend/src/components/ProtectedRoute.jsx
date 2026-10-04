import React from 'react';
import { useAuth } from '../context/AuthContext';
import LoginPage from '../pages/LoginPage';
import { Shield, Loader2, Lock } from 'lucide-react';

export default function ProtectedRoute({ children, setActivePage, requiredPage }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center space-y-3 text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
        <span className="text-xs font-mono">Authenticating session...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-6">
        <div className="max-w-md mx-auto p-4 rounded-2xl bg-cyan-950/40 border border-cyan-800/50 text-cyan-300 text-xs flex items-center space-x-3 text-left">
          <div className="p-2 rounded-lg bg-cyan-900/60 text-cyan-400 shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold block text-slate-100">Authentication Required</span>
            <span>Please sign in or create an account to access StegoVault features.</span>
          </div>
        </div>

        <LoginPage
          setActivePage={setActivePage}
          onSuccessRedirect={requiredPage || 'encode'}
        />
      </div>
    );
  }

  return <>{children}</>;
}
