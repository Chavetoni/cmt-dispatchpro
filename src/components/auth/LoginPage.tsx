/**
 * Login Page Component
 *
 * Full-screen password gate matching the DispatchPro dark theme.
 * Uses a single shared password for authentication.
 */

import React, { useState, useCallback, type FormEvent } from 'react';
import { Lock, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react';
import { usePasswordAuth } from '@/contexts/PasswordAuthContext';

export function LoginPage() {
  const { login } = usePasswordAuth();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      setError(null);
      setIsLoading(true);

      // Small delay for UX feedback
      await new Promise((resolve) => setTimeout(resolve, 300));

      const success = login(password);
      if (!success) {
        setError('Incorrect password. Please try again.');
        setIsLoading(false);
      }
      // If successful, component will unmount as parent shows authenticated content
    },
    [login, password]
  );

  return (
    <div className="min-h-screen dark:bg-brand-dark bg-light-bg flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Ambient Background Glows */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        {/* Top Right Orange Glow */}
        <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] bg-brand-orange/20 rounded-full blur-[120px] dark:mix-blend-screen mix-blend-multiply dark:opacity-60 opacity-30"></div>
        {/* Bottom Left Red/Orange Glow */}
        <div className="absolute bottom-[-20%] left-[-10%] w-[900px] h-[900px] bg-brand-red/25 rounded-full blur-[150px] dark:mix-blend-screen mix-blend-multiply dark:opacity-60 opacity-30"></div>
      </div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-md">
        {/* Logo / Branding */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold">
            <span className="text-brand-orange">Dispatch</span>
            <span className="dark:text-zinc-400 text-slate-600">Pro</span>
          </h1>
        </div>

        {/* Login Card */}
        <div className="glass-card rounded-2xl overflow-hidden">
          {/* Orange Top Border */}
          <div className="h-1 bg-gradient-to-r from-brand-orange to-brand-red"></div>

          <div className="p-8">
            {/* Header */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold dark:text-white text-slate-900 mb-2">
                Welcome back
              </h2>
              <p className="dark:text-zinc-400 text-slate-600">
                Enter the password to access the dashboard.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Password Field */}
              <div>
                <label className="block text-sm font-medium dark:text-zinc-300 text-slate-700 mb-2">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock size={18} className="dark:text-zinc-500 text-slate-400" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    className={`w-full dark:bg-white/5 bg-slate-50 border dark:text-white text-slate-900 rounded-xl pl-11 pr-12 py-3 focus:outline-none transition-colors dark:placeholder:text-zinc-600 placeholder:text-slate-400 ${
                      error
                        ? 'border-red-500/50 focus:border-red-500'
                        : 'dark:border-white/10 border-slate-200 focus:border-brand-orange/50'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center dark:text-zinc-500 text-slate-400 hover:text-brand-orange transition-colors"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="text-red-500 dark:text-red-400 text-sm text-center py-2 px-4 rounded-lg bg-red-500/10 border border-red-500/20">
                  {error}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading || !password}
                className="w-full btn-primary rounded-xl py-3.5 font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign in</span>
                    <ArrowRight size={20} />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
