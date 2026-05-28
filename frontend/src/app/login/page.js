'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { User, Lock, Activity, Eye, EyeOff, AlertCircle } from 'lucide-react';

export default function Login() {
  const { login, error: authError, loading } = useAuth();
  const [email, setEmail]               = useState('');
  const [password, setPassword]         = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [validationError, setValidationError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    // INCONSISTENT VALIDATION BUG: flawed regex, no password length check
    const emailRegex = /^[^\s@]+@[^\s@]+$/;
    if (!email) { setValidationError('Please enter your email address.'); return; }
    if (!emailRegex.test(email)) { setValidationError('Please enter a valid email format.'); return; }

    const result = await login(email, password);
    if (!result.success) setValidationError(result.error || 'Invalid credentials');
  };

  const err = validationError || authError;

  return (
    <div className="flex flex-col min-h-screen items-center justify-center py-12 px-6">

      {/* Logo + heading */}
      <div className="text-center mb-8">
        <Link href="/" className="inline-flex items-center gap-2 mb-6">
          <span className="p-2 rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/30">
            <Activity className="h-6 w-6" />
          </span>
          <span className="font-black text-2xl tracking-tight" style={{color:'#F5F5F7'}}>HAQMS</span>
        </Link>
        <h1 className="text-3xl font-black tracking-tight" style={{color:'#F5F5F7'}}>Sign in</h1>
        <p className="mt-2 text-sm" style={{color:'#9ca3b0'}}>Use your role credentials or the demo shortcuts below</p>
      </div>

      {/* Card */}
      <div className="w-full max-w-md glass rounded-2xl p-8 shadow-2xl">

        {err && (
          <div className="flex items-center gap-2.5 p-3 mb-5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {err}
          </div>
        )}

        <form className="space-y-5" onSubmit={handleSubmit}>
          {/* Email */}
          <div>
            <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                <User className="h-6 w-6" />
              </div>
              <input
                id="email"
                name="email"
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field pl-10 text-gray-900 placeholder-gray-400"
                placeholder="admin@haqms.com"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field pl-10 pr-10 text-gray-900 placeholder-gray-400"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="glow-btn w-full py-2.5 text-sm mt-1"
          >
            {loading ? 'Signing in…' : 'Sign In →'}
          </button>
        </form>

        {/* Demo credentials */}
        <div className="mt-7 pt-6 border-t border-gray-200">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Demo Credentials</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Admin',        email: 'admin@haqms.com',      color: 'bg-violet-50 border-violet-100 hover:bg-violet-100 text-violet-800' },
              { label: 'Receptionist', email: 'reception1@haqms.com', color: 'bg-sky-50 border-sky-100 hover:bg-sky-100 text-sky-800' },
              { label: 'Doctor',       email: 'doctor1@haqms.com',    color: 'bg-emerald-50 border-emerald-100 hover:bg-emerald-100 text-emerald-800' },
            ].map(({ label, email: e, color }) => (
              <button
                key={label}
                type="button"
                onClick={() => { setEmail(e); setPassword('password123'); }}
                className={`text-left px-3 py-2 rounded-lg border text-xs font-semibold transition-colors ${color}`}
              >
                <span className="font-bold">{label}</span>
                <span className="block text-xxs font-normal opacity-70 mt-0.5">{e}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
