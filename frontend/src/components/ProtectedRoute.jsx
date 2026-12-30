import React from 'react';
import { useAuth } from '../context/AuthContext';
import LoginPage from '../pages/LoginPage';
import { Shield, Loader2, Lock } from 'lucide-react';

export default function ProtectedRoute({ children, setActivePage, requiredPage }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center space-y-3 text-[#D7D8C9]">
        <Loader2 className="w-8 h-8 animate-spin text-[#D4A83F]" />
        <span className="text-xs font-mono text-[#D7D8C9]">Authenticating session...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-6">
        <div className="max-w-md mx-auto p-4 rounded-2xl bg-[#192B19] border border-[#3D5228] text-[#D7D8C9] text-xs flex items-center space-x-3 text-left shadow-lg">
          <div className="p-2 rounded-lg bg-[#102010] text-[#D4A83F] shrink-0 border border-[#3D5228]">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold block text-[#F5F3E8]">Authentication Required</span>
            <span className="text-[#D7D8C9]">Please sign in or create an account to access StegoVault features.</span>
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
