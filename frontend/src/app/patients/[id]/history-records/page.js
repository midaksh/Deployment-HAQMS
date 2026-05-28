'use client';

// PHASE 5: Incomplete Feature Delivery | Issue No - 1: Missing patient history-records page
// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/common/Navbar';
import Link from 'next/link';
import {
  ArrowLeft, User, Phone, Mail, CalendarDays,
  ClipboardList, Activity, CheckCircle, XCircle, Clock, AlertCircle,
} from 'lucide-react';

function StatusBadge({ status }) {
  const map = {
    COMPLETED: { cls: 'badge-success',   icon: <CheckCircle className="h-3 w-3" /> },
    CANCELLED: { cls: 'badge-cancelled', icon: <XCircle     className="h-3 w-3" /> },
    PENDING:   { cls: 'badge-pending',   icon: <Clock        className="h-3 w-3" /> },
  };
  const s = map[status] || map.PENDING;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xxs font-bold uppercase ${s.cls}`}>
      {s.icon}{status}
    </span>
  );
}

export default function PatientHistoryRecords() {
  const { id }    = useParams();
  const router    = useRouter();
  const { user, token, loading: authLoading, API_BASE_URL } = useAuth();

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.push('/login'); return; }
    if (user.role !== 'DOCTOR' && user.role !== 'ADMIN') { router.push('/dashboard'); return; }

    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/patients/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error(res.status === 404 ? 'Patient not found.' : 'Failed to load patient record.');
        setPatient(await res.json());
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [authLoading, user, id, token, API_BASE_URL, router]);

  /* Loading */
  if (authLoading || loading) return (
    <div className="min-h-screen flex flex-col dashboard-page">
      <Navbar />
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="pulse-loader mx-auto"><div/><div/></div>
          <p className="mt-4 text-sm font-semibold text-[#9ca3b0]">Loading clinical records…</p>
        </div>
      </div>
    </div>
  );

  /* Error */
  if (error) return (
    <div className="min-h-screen flex flex-col dashboard-page">
      <Navbar />
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="glass p-10 rounded-2xl text-center max-w-md">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="h-7 w-7 text-rose-500" />
          </div>
          <h2 className="text-lg font-black text-gray-900 mb-1">Could not load record</h2>
          <p className="text-sm text-gray-500 mb-6">{error}</p>
          <Link href="/dashboard" className="glow-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm rounded-xl">
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );

  const appointments = patient?.appointments ?? [];
  const completed    = appointments.filter(a => a.status === 'COMPLETED').length;
  const pending      = appointments.filter(a => a.status === 'PENDING').length;
  const cancelled    = appointments.filter(a => a.status === 'CANCELLED').length;

  return (
    <div className="min-h-screen flex flex-col dashboard-page">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto p-6 sm:p-8 space-y-6">

        {/* Back link */}
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-gray-900 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>

        {/* Patient header */}
        <div className="glass rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
              <User className="h-7 w-7 text-indigo-600" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-gray-900">{patient.name}</h1>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mt-0.5">
                {patient.gender} · {patient.age} yrs
              </p>
              <div className="flex flex-wrap gap-3 mt-2">
                {patient.phoneNumber && (
                  <span className="flex items-center gap-1.5 text-xs text-gray-500">
                    <Phone className="h-3.5 w-3.5 text-gray-400" />{patient.phoneNumber}
                  </span>
                )}
                {patient.email && (
                  <span className="flex items-center gap-1.5 text-xs text-gray-500">
                    <Mail className="h-3.5 w-3.5 text-gray-400" />{patient.email}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Stat pills */}
          <div className="flex gap-3 shrink-0">
            {[
              { val: appointments.length, label: 'Total',     cls: 'bg-gray-50 border-gray-200 text-gray-800' },
              { val: completed,           label: 'Done',      cls: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
              { val: pending,             label: 'Pending',   cls: 'bg-amber-50 border-amber-200 text-amber-700' },
              { val: cancelled,           label: 'Cancelled', cls: 'bg-rose-50 border-rose-200 text-rose-600' },
            ].map(({ val, label, cls }) => (
              <div key={label} className={`text-center px-3 py-2.5 rounded-xl border min-w-[60px] ${cls}`}>
                <span className="block text-2xl font-black">{val}</span>
                <span className="block text-xxs font-bold uppercase tracking-wide opacity-70 mt-0.5">{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Medical history */}
        <div className="glass rounded-2xl p-6">
          <h2 className="text-sm font-black text-gray-900 flex items-center gap-2 mb-4">
            <Activity className="h-4 w-4 text-indigo-600" />
            Clinical Background / Medical Anamnesis
          </h2>
          {patient.medicalHistory ? (
            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{patient.medicalHistory}</p>
          ) : (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-gray-50 border border-gray-200 text-gray-500 text-sm">
              <AlertCircle className="h-4 w-4 shrink-0" />
              No medical history on record for this patient.
            </div>
          )}
        </div>

        {/* Appointment history */}
        <div className="glass rounded-2xl p-6">
          <h2 className="text-sm font-black text-gray-900 flex items-center gap-2 mb-6">
            <ClipboardList className="h-4 w-4 text-indigo-600" />
            Full Appointment History
            <span className="ml-auto text-xs font-semibold text-gray-400">{appointments.length} records</span>
          </h2>

          {appointments.length === 0 ? (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-gray-50 border border-gray-200 text-gray-500 text-sm">
              <CalendarDays className="h-4 w-4 shrink-0" />
              No appointments found for this patient.
            </div>
          ) : (
            <div className="space-y-2.5">
              {[...appointments]
                .sort((a, b) => new Date(b.appointmentDate) - new Date(a.appointmentDate))
                .map(appt => (
                  <div key={appt.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-gray-50 border border-gray-200 hover:border-indigo-200 hover:bg-indigo-50/30 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="text-center min-w-[44px]">
                        <span className="block text-xl font-black text-gray-900">
                          {new Date(appt.appointmentDate).getDate()}
                        </span>
                        <span className="block text-xxs text-gray-400 font-bold uppercase">
                          {new Date(appt.appointmentDate).toLocaleString('default', { month: 'short' })} {new Date(appt.appointmentDate).getFullYear()}
                        </span>
                      </div>
                      <div className="w-px h-9 bg-gray-200" />
                      <div>
                        <p className="text-sm font-bold text-gray-900">
                          {new Date(appt.appointmentDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">{appt.reason || 'No reason provided'}</p>
                      </div>
                    </div>
                    <StatusBadge status={appt.status} />
                  </div>
                ))
              }
            </div>
          )}
        </div>

      </main>
    </div>
  );
}
