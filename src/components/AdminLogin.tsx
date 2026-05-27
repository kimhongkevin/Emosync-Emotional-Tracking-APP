import React, { useState } from 'react';
import { Lock, User, ShieldAlert, Sparkles, LogIn } from 'lucide-react';

interface AdminLoginProps {
  onLoginSuccess: () => void;
}

export default function AdminLogin({ onLoginSuccess }: AdminLoginProps) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Short timeout to simulate validation lookups nicely
    setTimeout(() => {
      if (username.trim() === 'admin' && password === 'admin123') {
        onLoginSuccess();
      } else {
        setError('Invalid matching manager credentials. Please check username or password.');
      }
      setIsLoading(false);
    }, 450);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="glass-card shadow-2xl rounded-3xl p-8 border border-white/60 relative overflow-hidden soft-shadow">
        {/* Subtle background bubble glow */}
        <div className="absolute top-0 right-0 w-24 h-24 bg-brand-primary/10 rounded-full filter blur-lg pointer-events-none" />
        <div className="absolute -bottom-8 -left-8 w-24 h-24 bg-brand-accent/5 rounded-full filter blur-lg pointer-events-none" />

        <div className="text-center mb-8">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-primary-container text-brand-primary mb-3">
            <Lock className="w-3 h-3" /> Secure Portal
          </span>
          <h2 className="font-display font-extrabold text-2xl text-brand-secondary-dark">
            HR Admin Desk
          </h2>
          <p className="text-brand-secondary text-xs mt-1">
            Sign in to analyze emotional trend lines, download mood history reports, and check workplace positivity index.
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3 rounded-xl bg-brand-error-container text-brand-error text-xs font-medium flex items-center gap-2 border border-brand-error/20 animate-pulse">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 text-left">
          {/* USERNAME FIELD */}
          <div className="space-y-1.5">
            <label htmlFor="username-input" className="text-xs font-bold text-brand-secondary-dark tracking-wide uppercase">
              Admin Username
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400 pointer-events-none">
                <User className="w-4 h-4" />
              </span>
              <input
                type="text"
                id="username-input"
                name="username"
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white/50 text-sm focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 transition-all placeholder:text-gray-400"
                placeholder="Enter username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
          </div>

          {/* PASSWORD FIELD */}
          <div className="space-y-1.5">
            <label htmlFor="password-input" className="text-xs font-bold text-brand-secondary-dark tracking-wide uppercase">
              Security Key Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400 pointer-events-none">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type="password"
                id="password-input"
                name="password"
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white/50 text-sm focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 transition-all placeholder:text-gray-400"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          {/* SIMULATION ACCESS HINT CARD */}
          <div className="p-3 bg-brand-primary-container/30 border border-brand-primary-container rounded-xl flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-brand-primary mt-0.5 shrink-0" />
            <div className="text-[11px] text-emerald-950 font-sans leading-normal">
              <span className="font-bold">Sandbox Mode enabled:</span> Use pre-filled credentials: <code className="font-mono bg-white/60 px-1 py-0.5 rounded text-brand-primary font-bold">admin</code> / <code className="font-mono bg-white/60 px-1 py-0.5 rounded text-brand-primary font-bold">admin123</code> to access instantly.
            </div>
          </div>

          {/* SUBMIT */}
          <button
            type="submit"
            id="login-btn"
            disabled={isLoading}
            className="w-full mt-2 py-3 px-4 rounded-xl font-display font-bold text-white bg-brand-primary hover:bg-brand-primary/90 transition-all duration-300 shadow-md flex items-center justify-center gap-1.5 hover:scale-[1.01] active:translate-y-px"
          >
            {isLoading ? (
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                <span className="w-4 h-4 border-2 border-white/60 border-t-white rounded-full animate-spin" />
                Validating security keys...
              </span>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                Sign In to Dashboard
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
