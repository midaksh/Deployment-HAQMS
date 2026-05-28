'use client';

import { useState, useEffect } from 'react';
import Navbar from '@/components/common/Navbar';
import { Activity, Bell, Monitor, RefreshCw, AlertCircle, Clock, UserCheck } from 'lucide-react';

export default function QueueMonitor() {
  const [tokens, setTokens]           = useState([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState('');
  const [refreshCount, setRefreshCount] = useState(0);

  // HARDCODED API BASE URL: Duplicated from AuthContext (code duplication smell)
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5002/api';

  const fetchQueueData = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/queue/public`);
      if (!res.ok) throw new Error('Failed to retrieve active token queue.');
      setTokens(await res.json());
      setError('');
    } catch (err) {
      console.error('Queue poll fetch error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueueData();
    // PHASE 4 fix: clearInterval on unmount prevents memory leak
    const id = setInterval(() => { fetchQueueData(); setRefreshCount(p => p + 1); }, 3000);
    return () => clearInterval(id);
  }, []);

  const groupedTokens = tokens.reduce((g, t) => {
    const id = t.doctorId;
    if (!g[id]) g[id] = { doctorName: t.doctor.name, specialization: t.doctor.specialization, calling: null, waiting: [] };
    if (t.status === 'CALLING') g[id].calling = t;
    else if (t.status === 'WAITING') g[id].waiting.push(t);
    return g;
  }, {});

  return (
    <div className="min-h-screen flex flex-col dashboard-page">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto p-6 sm:p-8">

        {/* Header */}
        <div className="glass rounded-2xl p-6 sm:p-7 mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-indigo-600 flex items-center justify-center shadow-md shadow-indigo-200">
              <Monitor className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black text-gray-900">Live Public Monitor Board</h1>
              <p className="text-xs text-gray-500 font-medium mt-0.5">Physician calling boards · auto-syncs every 3 s</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
              <RefreshCw className="h-3 w-3 animate-spin" />
              Live · {refreshCount} polls
            </span>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 p-4 mb-6 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span><strong>Sync Error:</strong> {error} — verify backend API is running.</span>
          </div>
        )}

        {/* Loading */}
        {loading && tokens.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24">
            <div className="pulse-loader"><div></div><div></div></div>
            <p className="mt-5 text-sm font-semibold text-[#9ca3b0]">Loading active queues…</p>
          </div>

        ) : Object.keys(groupedTokens).length === 0 ? (
          <div className="glass p-14 text-center rounded-2xl border-2 border-dashed border-gray-200">
            <Bell className="h-12 w-12 text-gray-300 mx-auto mb-4 animate-bounce" />
            <h3 className="text-lg font-bold text-gray-800">No Active Tokens</h3>
            <p className="mt-2 text-gray-500 text-sm max-w-md mx-auto">
              No check-ins for today yet. Use the Receptionist dashboard to generate tokens.
            </p>
          </div>

        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Object.entries(groupedTokens).map(([docId, info]) => (
              <div key={docId} className="glass rounded-2xl overflow-hidden flex flex-col">

                {/* Doctor header */}
                <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center">
                    <Activity className="h-4 w-4 text-indigo-600" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm">{info.doctorName}</p>
                    <p className="text-xs text-indigo-600 font-semibold">{info.specialization}</p>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col gap-5">
                  {/* Now Calling */}
                  <div>
                    <p className="text-xxs font-bold text-gray-400 uppercase tracking-widest mb-2.5 flex items-center gap-1">
                      <UserCheck className="h-3 w-3" /> Now Calling
                    </p>
                    {info.calling ? (
                      <div className="rounded-xl bg-indigo-600 p-5 text-center shadow-lg shadow-indigo-200">
                        <span className="block text-5xl font-black text-white tracking-wide">
                          #{info.calling.tokenNumber}
                        </span>
                        <span className="block text-xs font-semibold text-indigo-200 mt-1.5">
                          {info.calling.patient.name}
                        </span>
                      </div>
                    ) : (
                      <div className="rounded-xl bg-gray-50 border border-gray-200 p-5 text-center">
                        <span className="block text-xl font-bold text-gray-400 italic">Idle</span>
                        <span className="block text-xs text-gray-400 mt-1">No patient being called</span>
                      </div>
                    )}
                  </div>

                  {/* Waiting */}
                  <div>
                    <p className="text-xxs font-bold text-gray-400 uppercase tracking-widest mb-2.5 flex items-center gap-1">
                      <Clock className="h-3 w-3" /> Waiting · {info.waiting.length}
                    </p>
                    {info.waiting.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {info.waiting.map(t => (
                          <span
                            key={t.id}
                            title={`Patient: ${t.patient.name}`}
                            className="px-3 py-1.5 rounded-lg bg-gray-100 border border-gray-200 text-xs font-bold text-gray-700"
                          >
                            #{t.tokenNumber}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-400 italic">No patients waiting</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
