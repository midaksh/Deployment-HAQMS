'use client';

import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { Activity, LogOut, LayoutDashboard, MonitorPlay, Shield } from 'lucide-react';

const ROLE_COLOR = {
  ADMIN:        'bg-violet-100 text-violet-700 border-violet-200',
  RECEPTIONIST: 'bg-sky-100 text-sky-700 border-sky-200',
  DOCTOR:       'bg-emerald-100 text-emerald-700 border-emerald-200',
};

export default function Navbar() {
  const { user, logout } = useAuth();
  if (!user) return null;

  return (
    <nav className="glass-nav sticky top-0 z-50 px-6 py-3.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between">

        {/* Brand */}
        <Link href="/" className="flex items-center gap-2 font-black text-xl tracking-tight text-[#111827]">
          <span className="p-1.5 rounded-lg bg-indigo-600 text-white">
            <Activity className="h-4 w-4" />
          </span>
          HAQMS
        </Link>

        {/* Nav links */}
        <div className="flex items-center gap-1">
          <Link
            href="/dashboard"
            className="flex items-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-gray-900 hover:bg-gray-100 px-3 py-2 rounded-lg transition-all"
          >
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </Link>
          <Link
            href="/queue"
            className="flex items-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-gray-900 hover:bg-gray-100 px-3 py-2 rounded-lg transition-all"
          >
            <MonitorPlay className="h-4 w-4" />
            Live Queue
          </Link>
        </div>

        {/* User chip + logout */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-sm font-bold text-gray-800">{user.name}</span>
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xxs font-bold uppercase border ${ROLE_COLOR[user.role] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
              <Shield className="h-2.5 w-2.5" />
              {user.role}
            </span>
          </div>

          <button
            onClick={logout}
            className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white border border-rose-100 hover:border-rose-600 transition-all duration-200"
            title="Sign Out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>

      </div>
    </nav>
  );
}
