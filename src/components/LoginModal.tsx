import React, { useState } from 'react';
import { KeyRound, LogIn, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginModal: React.FC = () => {
  const { currentUser, loginWithCredentials, loading, roleUpdateNotice, clearRoleUpdateNotice } = useAuth();
  const [emailInput, setEmailInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (currentUser) return null; // Already logged in

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!emailInput || !pinInput) {
      setErrorMsg('Please enter your authorized email or username and credential PIN.');
      return;
    }
    const success = await loginWithCredentials(emailInput, pinInput);
    if (!success) {
      setErrorMsg('Invalid login credentials or PIN. Please verify your authorized credentials with the Delegation Administrator.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-8">
        
        {/* Banner */}
        <div className="bg-gradient-to-br from-emerald-600 via-teal-700 to-slate-900 p-6 text-white text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 -mr-6 -mt-6 w-24 h-24 bg-white/10 rounded-full blur-xl pointer-events-none" />
          <h1 className="text-xl font-extrabold tracking-tight">CITY OF BAIS</h1>
          <p className="text-xs uppercase tracking-widest text-emerald-200 font-semibold mt-0.5">
            2026 Batang Pinoy Delegation Hub
          </p>
          <div className="inline-block mt-3 px-3 py-1 bg-emerald-500/25 border border-emerald-400/30 rounded-full text-[11px] font-medium text-emerald-100">
            Dec 11 - 18, 2026 • Official Delegation Portal
          </div>
        </div>

        {/* Form Container */}
        <div className="p-6 space-y-5">
          <div className="text-center">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Secure Delegation Access</h2>
          </div>

          {/* Role access update notification */}
          {roleUpdateNotice && (
            <div className="p-3.5 bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold block">User Access Update Triggered</span>
                <p className="text-[11px] leading-relaxed">{roleUpdateNotice}</p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 rounded-xl text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleCredentialsSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Authorized Email / Username
              </label>
              <input
                type="text"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="e.g. internalaudit.baiscity@gmail.com"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Access Credential PIN / Key
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Enter credential PIN"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
                />
                <KeyRound className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold rounded-xl text-sm transition-all shadow-md hover:shadow-emerald-600/20 flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              {loading ? 'Authenticating...' : 'Sign In with Credentials'}
            </button>
          </form>
        </div>

      </div>
    </div>
  );
};
