'use client';

import Link from 'next/link';
import { Activity, MonitorPlay, Users, CalendarDays, ArrowRight, Stethoscope, ClipboardList } from 'lucide-react';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">

      {/* ── Hero ── */}
      <section className="flex-1 flex flex-col items-center justify-center px-6 pt-20 pb-16 text-center">

        {/* Live badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-[#F5F5F7] text-xs font-semibold mb-8 backdrop-blur-sm">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          Live Queue Tracking Active
        </div>

        {/* Title */}
        <h1 className="text-5xl sm:text-7xl font-black tracking-tight leading-none mb-4">
          <span className="text-[#F5F5F7]">HAQ</span><span className="text-indigo-400">MS</span>
        </h1>
        <p className="text-lg sm:text-xl font-semibold text-[#c5c8d6] mb-4 max-w-xl">
          Hospital Appointment & Queue Management System
        </p>
        <p className="text-sm text-[#8b90a0] max-w-2xl leading-relaxed mb-12">
          A modern, full-stack hospital operations platform for appointments, check-ins, and live queue flow.
        </p>

        {/* CTA cards */}
        <div className="grid gap-5 sm:grid-cols-2 w-full max-w-2xl">
          <Link href="/login" className="group">
            <div className="glass rounded-2xl p-7 text-left transition-all duration-250 hover:-translate-y-1 hover:shadow-indigo-200/40 hover:shadow-2xl">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center mb-5 shadow-lg group-hover:scale-110 transition-transform">
                <Users className="h-5 w-5 text-white" />
              </div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                Staff Portal
                <ArrowRight className="h-4 w-4 text-gray-400 group-hover:translate-x-1 group-hover:text-indigo-600 transition-all" />
              </h2>
              <p className="mt-1.5 text-sm text-gray-500 leading-relaxed">
                Role-based dashboards for Admins, Doctors, and Receptionists.
              </p>
            </div>
          </Link>

          <Link href="/queue" className="group">
            <div className="glass rounded-2xl p-7 text-left transition-all duration-250 hover:-translate-y-1 hover:shadow-indigo-200/40 hover:shadow-2xl">
              <div className="w-10 h-10 rounded-xl bg-sky-500 flex items-center justify-center mb-5 shadow-lg group-hover:scale-110 transition-transform">
                <MonitorPlay className="h-5 w-5 text-white" />
              </div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                Live Public Monitor
                <ArrowRight className="h-4 w-4 text-gray-400 group-hover:translate-x-1 group-hover:text-sky-500 transition-all" />
              </h2>
              <p className="mt-1.5 text-sm text-gray-500 leading-relaxed">
                Real-time patient calling board auto-synced every 3 seconds.
              </p>
            </div>
          </Link>
        </div>

        {/* Feature chips */}
        <div className="flex flex-wrap justify-center gap-2.5 mt-10">
          {[
            { icon: <Stethoscope className="h-3.5 w-3.5" />, label: 'Doctor Worklist' },
            { icon: <CalendarDays className="h-3.5 w-3.5" />, label: 'Appointment Booking' },
            { icon: <ClipboardList className="h-3.5 w-3.5" />, label: 'Patient Registry' },
            { icon: <Activity className="h-3.5 w-3.5" />, label: 'Queue Tokens' },
          ].map(({ icon, label }) => (
            <span key={label} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/8 border border-white/12 text-[#9ca3b0] text-xs font-medium">
              {icon}
              {label}
            </span>
          ))}
        </div>
      </section>

      <footer className="text-center text-[#6b7280] text-xs pb-8">
        HAQMS Platform · {new Date().getFullYear()}
      </footer>
    </div>
  );
}
