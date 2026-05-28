'use client';

import Link from 'next/link';
import { ArrowLeft, Activity } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex flex-col min-h-screen justify-center items-center py-12 px-6 lg:px-8 text-center">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <Link href="/" className="inline-flex items-center gap-2 text-teal-600 dark:text-teal-400 font-extrabold text-3xl mb-8">
          <Activity className="h-8 w-8 animate-pulse" />
          HAQMS
        </Link>
        
        <div className="glass p-8 rounded-2xl border border-gray-200 shadow-xl max-w-sm mx-auto">
          <div className="p-4 bg-gray-100 text-gray-500 rounded-full w-fit mx-auto mb-6">
            <Activity className="h-10 w-10 animate-pulse" />
          </div>
          
          <h2 className="text-4xl font-black text-slate-800 dark:text-slate-100">404</h2>
          <h3 className="mt-2 text-xl font-bold text-slate-800 dark:text-slate-100">
            Page Not Found
          </h3>
          
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            The page you are looking for does not exist or may have been moved.
          </p>

          <div className="mt-8">
            <Link
              href="/dashboard"
              className="glow-btn inline-flex items-center justify-center gap-2 py-2.5 px-4 border border-transparent rounded-lg shadow-md text-sm font-bold text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 transition-all duration-300 w-full"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
