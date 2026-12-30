import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Shield, Lock, Mail, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';
import StegoVaultLogo from '../components/StegoVaultLogo';

export default function LoginPage({ setActivePage, onSuccessRedirect = 'encode' }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);

    if (!email.trim() || !password.trim()) {
      setFormError('Please enter both email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      await login(email.trim(), password);
      if (setActivePage) {
        setActivePage(onSuccessRedirect);
      }
    } catch (err) {
      // Display generic clean error message to prevent enumeration
      setFormError(err.message || 'Invalid email or password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-12 px-4">
      <div className="glass-panel rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden text-left border border-[#3D5228]">
        {/* Decorative Top Glow */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-[#1D321D]/50 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="space-y-3 text-center pb-6 border-b border-[#3D5228]">
          <div className="flex justify-center">
            <StegoVaultLogo
              className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-[0_0_20px_rgba(212,168,63,0.3)]"
            />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">
              <span className="text-[#F5F3E8]">Sign In to </span>
              <span className="text-[#F5F3E8]">STEGO </span>
              <span className="text-[#D4A83F]">VAULT</span>
            </h2>
            <p className="text-xs text-[#D7D8C9] mt-1">
              Access authenticated steganography and steganalysis tools
            </p>
          </div>
        </div>

        {/* Error Alert */}
        {formError && (
          <div className="mt-6 p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-200 text-xs flex items-start space-x-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-mono font-medium text-[#F5F3E8] flex items-center space-x-1.5">
              <Mail className="w-3.5 h-3.5 text-[#D4A83F]" />
              <span>Email Address</span>
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@example.com"
              className="glass-input w-full px-4 py-2.5 rounded-xl text-[#F5F3E8] text-xs placeholder:text-[#A8AD9B] transition"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono font-medium text-[#F5F3E8] flex items-center space-x-1.5">
              <Lock className="w-3.5 h-3.5 text-[#D4A83F]" />
              <span>Account Password</span>
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="glass-input w-full px-4 py-2.5 rounded-xl text-[#F5F3E8] text-xs placeholder:text-[#A8AD9B] transition"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 px-4 mt-2 rounded-xl btn-gold font-bold text-xs shadow-lg shadow-black/20 transition-all cursor-pointer flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Authenticating...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Footer Link to Register */}
        <div className="mt-6 pt-4 border-t border-[#3D5228] text-center text-xs text-[#D7D8C9]">
          <span>Don't have an account? </span>
          <button
            onClick={() => setActivePage && setActivePage('register')}
            className="text-[#F5F3E8] hover:text-[#D4A83F] font-bold underline underline-offset-2 transition cursor-pointer"
          >
            Create Account
          </button>
        </div>
      </div>
    </div>
  );
}
