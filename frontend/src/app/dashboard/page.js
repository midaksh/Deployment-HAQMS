'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/common/Navbar';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Users, CalendarDays, Activity, Search, Sparkles, UserPlus, 
  Trash2, ClipboardList, TrendingUp, DollarSign, Award, Clock,
  ArrowRight, CheckCircle, Volume2
} from 'lucide-react';

export default function Dashboard() {
  const { user, token, loading, API_BASE_URL, logout } = useAuth();
  const router = useRouter();

  // Global State (hooks must run on every render — never return before hooks)
  const [activeTab, setActiveTab] = useState('patients');

  // ==========================================
  // STATE FOR RECEPTIONIST WORKFLOWS
  // ==========================================
  const [patients, setPatients] = useState([]);
  const [patientsLoading, setPatientsLoading] = useState(false);
  const [patientSearch, setPatientSearch] = useState('');
  const [patientGender, setPatientGender] = useState('All');
  const [patientsPagination, setPatientsPagination] = useState({ page: 1, totalPages: 1 });
  
  // Registration Form
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAge, setRegAge] = useState('');
  const [regGender, setRegGender] = useState('Male');
  const [regHistory, setRegHistory] = useState('');
  const [regMessage, setRegMessage] = useState('');

  // Queue and Appointment Booking
  const [doctorsList, setDoctorsList] = useState([]);
  const [bookingPatientId, setBookingPatientId] = useState('');
  const [bookingDoctorId, setBookingDoctorId] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [bookingReason, setBookingReason] = useState('');
  const [bookingMessage, setBookingMessage] = useState('');
  const [checkinMessage, setCheckinMessage] = useState('');

  // ==========================================
  // STATE FOR DOCTOR WORKFLOWS
  // ==========================================
  const [doctorAppointments, setDoctorAppointments] = useState([]);
  const [doctorQueue, setDoctorQueue] = useState([]);
  const [selectedPatientHistory, setSelectedPatientHistory] = useState(null);

  // ==========================================
  // STATE FOR ADMIN WORKFLOWS
  // ==========================================
  const [adminReportData, setAdminReportData] = useState(null);
  const [adminReportLoading, setAdminReportLoading] = useState(false);
  const [adminSearchQuery, setAdminSearchQuery] = useState('');

  // Selected doctor for the patient-directory quick check-in selector
  const [directoryCheckinDoctorId, setDirectoryCheckinDoctorId] = useState('');

  // Walk-in quick check-in form state (replaces raw DOM getElementById reads)
  const [walkinPatientId, setWalkinPatientId] = useState('');
  const [walkinDoctorId, setWalkinDoctorId] = useState('');

  // Navigation guard + default tab per role (after auth finishes loading)
  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    setActiveTab(
      user.role === 'ADMIN'
        ? 'reports'
        : user.role === 'RECEPTIONIST'
          ? 'patients'
          : 'appointments'
    );
  }, [loading, user, router]);

  // ==========================================
  // RECEPTIONIST FUNCTIONS
  // ==========================================
  
  // Fetch Patients List
  const fetchPatients = async (page = 1) => {
    setPatientsLoading(true);
    try {
      // Inefficient memory pagination called from client
      const res = await fetch(`${API_BASE_URL}/patients?page=${page}&limit=5&search=${patientSearch}&gender=${patientGender}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setPatients(data.patients);
        setPatientsPagination({
          page: data.pagination.page,
          totalPages: data.pagination.totalPages,
          totalPatients: data.pagination.totalPatients
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setPatientsLoading(false);
    }
  };

  // PHASE 4: Frontend Memory & React Optimization | Issue No - 2: Unnecessary re-renders (search calls on every keystroke)
  // Debounce the fetch so fast typing doesn't spam the API or cause excessive state churn.
  // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
  useEffect(() => {
    if (!user || !(user.role === 'RECEPTIONIST' || user.role === 'ADMIN')) return;

    const timerId = setTimeout(() => {
      fetchPatients(1);
    }, 300);

    return () => clearTimeout(timerId);
  }, [patientSearch, patientGender, user]);

  // Fetch Doctors for booking drop-down.
  // Guard: only run once a valid token is available (token is null on the very first render
  // before localStorage hydration finishes, which causes 'jwt malformed' and crashes .map()).
  const fetchDoctorsDropdown = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/doctors`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setDoctorsList(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (token) fetchDoctorsDropdown();
  }, [token]);

  // Handle Patient Registration
  const handleRegisterPatient = async (e) => {
    e.preventDefault();
    setRegMessage('');

    // INCONSISTENT VALIDATION: Receptionist form doesn't validate telephone structure on client, 
    // leading to database pollution (e.g. text telephone values)
    if (!regName || !regPhone || !regAge) {
      setRegMessage('Error: Name, Age and Phone number are required.');
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/patients`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          phoneNumber: regPhone,
          age: regAge,
          gender: regGender,
          medicalHistory: regHistory
        })
      });

      const data = await res.json();
      if (res.ok) {
        setRegMessage('Success: Patient registered successfully!');
        // Clear fields
        setRegName('');
        setRegEmail('');
        setRegPhone('');
        setRegAge('');
        setRegHistory('');
        // Refresh directory
        fetchPatients(1);
      } else {
        setRegMessage(`Error: ${data.error || 'Failed to register'}`);
      }
    } catch (err) {
      setRegMessage(`Error: ${err.message}`);
    }
  };

  // Handle Appointment Booking
  const handleBookAppointment = async (e) => {
    e.preventDefault();
    setBookingMessage('');

    if (!bookingPatientId || !bookingDoctorId || !bookingDate) {
      setBookingMessage('Error: All booking fields are required.');
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          patientId: bookingPatientId,
          doctorId: bookingDoctorId,
          appointmentDate: bookingDate,
          reason: bookingReason
        })
      });

      const data = await res.json();
      if (res.ok) {
        setBookingMessage('Success: Appointment booked successfully!');
        setBookingReason('');
        if (user.role === 'DOCTOR') fetchDoctorWorklist();
      } else {
        setBookingMessage(`Error: ${data.error || 'Failed to book'}`);
      }
    } catch (err) {
      setBookingMessage(`Error: ${err.message}`);
    }
  };

  // Delete Patient (Bypassed authorization admin check!)
  const handleDeletePatient = async (id) => {
    if (!confirm('Are you sure you want to delete this patient record?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/patients/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || 'Patient deleted.');
        fetchPatients(patientsPagination.page);
      } else {
        alert(`Error: ${data.error || 'Unauthorized deletion!'}`);
      }
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  // Queue Token Checkin (Race condition API!)
  const handleQueueCheckin = async (patientId, doctorId, appointmentId = null) => {
    setCheckinMessage('');
    try {
      const res = await fetch(`${API_BASE_URL}/queue/checkin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ patientId, doctorId, appointmentId })
      });
      const data = await res.json();
      if (res.ok) {
        setCheckinMessage(`Checked in! Generated Token #${data.token.tokenNumber}`);
        if (user.role === 'DOCTOR') fetchDoctorWorklist();
      } else {
        setCheckinMessage(`Error check-in: ${data.error}`);
      }
    } catch (err) {
      setCheckinMessage(`Error: ${err.message}`);
    }
  };

  // ==========================================
  // DOCTOR WORKFLOW FUNCTIONS
  // ==========================================
  const fetchDoctorWorklist = async () => {
    if (!user || user.role !== 'DOCTOR') return;
    try {
      // Find matching doctor from doctors dropdown using user ID link
      const matchedDoc = doctorsList.find(d => d.userId === user.id);
      if (!matchedDoc) return;

      // Fetch only today's appointments so the "Daily Bookings" list reflects today's workload.
      // Walk-in check-ins automatically create an appointment on the same day, so they also appear here.
      const todayStr = new Date().toISOString().split('T')[0];
      const appRes = await fetch(`${API_BASE_URL}/appointments?doctorId=${matchedDoc.id}&date=${todayStr}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const appData = await appRes.json();
      if (appData.success) {
        setDoctorAppointments(appData.appointments);
      }

      // 2. Fetch queue list for this doctor today
      const queueRes = await fetch(`${API_BASE_URL}/queue?doctorId=${matchedDoc.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const queueData = await queueRes.json();
      setDoctorQueue(queueData);

    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (user?.role === 'DOCTOR' && doctorsList.length > 0) {
      fetchDoctorWorklist();
    }
  }, [doctorsList, user, activeTab]);

  // Update token status (WAITING -> CALLING -> COMPLETED / SKIPPED)
  const handleUpdateQueueStatus = async (tokenId, newStatus) => {
    try {
      const res = await fetch(`${API_BASE_URL}/queue/${tokenId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (res.ok) {
        // Optimistic UI refresh so status changes are visible immediately
        setDoctorQueue((prev) =>
          prev.map((t) => (t.id === tokenId ? { ...t, ...data, status: newStatus } : t))
        );
        await fetchDoctorWorklist();
      } else {
        alert(data.error || 'Failed to update queue status');
      }
    } catch (e) {
      console.error(e);
      alert('Failed to update queue status. Please try again.');
    }
  };

  // Complete consultation of an appointment
  const handleCompleteAppointment = async (appId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/appointments/${appId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'COMPLETED' })
      });
      if (res.ok) {
        fetchDoctorWorklist();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // ==========================================
  // ADMIN SYSTEM WORKFLOWS
  // ==========================================
  
  // Slow report generator fetch
  const generateSystemReport = async () => {
    setAdminReportLoading(true);
    try {
      // Calls slow nested aggregation endpoint
      const res = await fetch(`${API_BASE_URL}/reports/doctor-stats`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setAdminReportData(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAdminReportLoading(false);
    }
  };

  // Search Doctors (SQL Injection vulnerable API!)
  const searchPhysiciansAdmin = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/doctors?search=${adminSearchQuery}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setDoctorsList(data);
      } else {
        alert(`API Error: ${data.sqlMessage || data.error}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-[#9ca3b0] text-sm font-semibold">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col dashboard-page">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto p-6 sm:p-8">
        
        {/* Navigation Tabs based on Role */}
        <div className="dashboard-tabs flex mb-8 overflow-x-auto gap-2">
          {user.role === 'ADMIN' && (
            <>
              <button
                onClick={() => setActiveTab('reports')}
                className={`dashboard-tab py-2.5 px-3 font-bold text-sm transition-all whitespace-nowrap ${activeTab === 'reports' ? 'dashboard-tab-active' : ''}`}
              >
                System Audit Reports
              </button>
              <button
                onClick={() => setActiveTab('physicians')}
                className={`dashboard-tab py-2.5 px-3 font-bold text-sm transition-all whitespace-nowrap ${activeTab === 'physicians' ? 'dashboard-tab-active' : ''}`}
              >
                Physician Registry
              </button>
            </>
          )}

          {(user.role === 'RECEPTIONIST' || user.role === 'ADMIN') && (
            <>
              <button
                onClick={() => setActiveTab('patients')}
                className={`dashboard-tab py-2.5 px-3 font-bold text-sm transition-all whitespace-nowrap ${activeTab === 'patients' ? 'dashboard-tab-active' : ''}`}
              >
                Patient Registry Directory
              </button>
              <button
                onClick={() => setActiveTab('book')}
                className={`dashboard-tab py-2.5 px-3 font-bold text-sm transition-all whitespace-nowrap ${activeTab === 'book' ? 'dashboard-tab-active' : ''}`}
              >
                Scheduling / Check-in Portal
              </button>
            </>
          )}

          {user.role === 'DOCTOR' && (
            <>
              <button
                onClick={() => setActiveTab('appointments')}
                className={`dashboard-tab py-2.5 px-3 font-bold text-sm transition-all whitespace-nowrap ${activeTab === 'appointments' ? 'dashboard-tab-active' : ''}`}
              >
                My Scheduled Bookings
              </button>
              <button
                onClick={() => setActiveTab('queue')}
                className={`dashboard-tab py-2.5 px-3 font-bold text-sm transition-all whitespace-nowrap ${activeTab === 'queue' ? 'dashboard-tab-active' : ''}`}
              >
                Active Calling Queue
              </button>
            </>
          )}
        </div>

        {/* Global Notifications Panel */}
        {checkinMessage && (
          <div className="p-4 mb-6 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-between text-sm">
            <span>{checkinMessage}</span>
            <button onClick={() => setCheckinMessage('')} className="font-bold underline text-xs">Dismiss</button>
          </div>
        )}

        {/* ==============================================================
            TAB: PATIENT REGISTRY (RECEPTIONIST & ADMIN)
            ============================================================== */}
        {activeTab === 'patients' && (
          <div className="space-y-8">
            <div className="grid gap-8 lg:grid-cols-3">
              {/* Directory Section */}
              <div className="lg:col-span-2 space-y-6">
                <div className="glass p-6 rounded-2xl shadow-md border border-gray-200">
                  <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2 mb-4">
                    <ClipboardList className="h-5 w-5 text-indigo-600" />
                    Patient Lookup Directory
                  </h3>

                  {/* Doctor selector for walk-in from the directory */}
                  <div className="mb-4 flex gap-3 items-center">
                    <label className="text-xs font-bold text-gray-500 whitespace-nowrap">Walk-in to:</label>
                    <select
                      value={directoryCheckinDoctorId}
                      onChange={(e) => setDirectoryCheckinDoctorId(e.target.value)}
                      className="flex-1 px-3 py-1.5 border border-gray-300 bg-white rounded-lg text-gray-900  text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">— Select doctor first —</option>
                      {doctorsList.map((d) => (
                        <option key={d.id} value={d.id}>{d.name} ({d.specialization})</option>
                      ))}
                    </select>
                  </div>

                  {/* Filters (Causes slow re-renders on keystroke) */}
                  <div className="flex gap-4 mb-6">
                    <div className="relative flex-1 rounded-lg shadow-sm">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                        <Search className="h-4 w-4" />
                      </div>
                      <input
                        type="text"
                        value={patientSearch}
                        onChange={(e) => setPatientSearch(e.target.value)}
                        placeholder="Search by name, phone or email..."
                        className="block w-full pl-9 pr-3 py-2 border border-gray-300 bg-white rounded-lg text-gray-900  focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                      />
                    </div>

                    <select
                      value={patientGender}
                      onChange={(e) => setPatientGender(e.target.value)}
                      className="px-3 py-2 border border-gray-300 bg-white rounded-lg text-gray-900  text-sm focus:outline-none"
                    >
                      <option value="All">All Genders</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  {/* Table listing */}
                  {patientsLoading ? (
                    <p className="text-center py-6 text-gray-400 animate-pulse text-sm">Synchronizing table data...</p>
                  ) : patients.length === 0 ? (
                    <p className="text-center py-6 text-gray-400 text-sm">No registered patients match this filter.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200 text-sm text-left">
                        <thead>
                          <tr className="text-gray-400 uppercase tracking-widest text-xxs font-bold border-b border-gray-200">
                            <th className="pb-3">Name</th>
                            <th className="pb-3">Contact</th>
                            <th className="pb-3">Age/Sex</th>
                            <th className="pb-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {patients.map((p) => (
                            <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                              <td className="py-3.5 font-bold text-gray-900">
                                {p.name}
                                {p.email && <span className="block text-xxs text-gray-400 font-normal mt-0.5">{p.email}</span>}
                              </td>
                              <td className="py-3.5 text-gray-500 font-medium">{p.phoneNumber}</td>
                              <td className="py-3.5 text-gray-500">
                                {p.age} yrs / <span className="capitalize">{p.gender}</span>
                              </td>
                              <td className="py-3.5 text-right space-x-2">
                                <button
                                  onClick={() => {
                                    if (!directoryCheckinDoctorId) {
                                      alert('Please select a doctor from the "Walk-in to" selector above first.');
                                      return;
                                    }
                                    handleQueueCheckin(p.id, directoryCheckinDoctorId);
                                  }}
                                  disabled={!directoryCheckinDoctorId}
                                  className="text-xxs px-2.5 py-1 rounded bg-indigo-50 text-indigo-600 font-bold hover:bg-indigo-600 hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                  title={directoryCheckinDoctorId ? `Walk in to ${doctorsList.find(d => d.id === directoryCheckinDoctorId)?.name || 'selected doctor'}` : 'Select a doctor first'}
                                >
                                  Walk In
                                </button>
                                
                                {/* Security flaw testing: Receptionist or doctor can delete since check is bypassed */}
                                <button
                                  onClick={() => handleDeletePatient(p.id)}
                                  className="text-xxs p-1 rounded bg-rose-50 text-rose-600 hover:bg-rose-500 hover:text-white transition-colors"
                                  title="Delete patient record"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Pagination control */}
                  <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-100">
                    <span className="text-xs text-gray-400 font-medium">
                      Page {patientsPagination.page} of {patientsPagination.totalPages}
                    </span>
                    <div className="flex gap-2">
                      <button
                        disabled={patientsPagination.page <= 1}
                        onClick={() => fetchPatients(patientsPagination.page - 1)}
                        className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold transition-colors"
                      >
                        ← Prev
                      </button>
                      <button
                        disabled={patientsPagination.page >= patientsPagination.totalPages}
                        onClick={() => fetchPatients(patientsPagination.page + 1)}
                        className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold transition-colors"
                      >
                        Next →
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Registration Form */}
              <div className="glass p-6 rounded-2xl shadow-md border border-gray-200 h-fit">
                <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2 mb-4">
                  <UserPlus className="h-5 w-5 text-indigo-600" />
                  New Registration
                </h3>

                {regMessage && (
                  <div className={`p-3 text-sm rounded-lg mb-4 ${regMessage.startsWith('Success') ? 'bg-indigo-50 text-indigo-600 border border-indigo-200' : 'bg-rose-500/15 text-rose-600 border border-rose-500/20'}`}>
                    {regMessage}
                  </div>
                )}

                <form onSubmit={handleRegisterPatient} className="space-y-4 text-xs font-semibold text-gray-700">
                  <div>
                    <label className="block mb-1">Patient Full Name*</label>
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Bruce Wayne"
                      className="block w-full px-3 py-2 border border-gray-300 bg-white rounded-lg text-gray-900  text-sm focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block mb-1">Age (Years)*</label>
                      <input
                        type="number"
                        required
                        value={regAge}
                        onChange={(e) => setRegAge(e.target.value)}
                        placeholder="35"
                        className="block w-full px-3 py-2 border border-gray-300 bg-white rounded-lg text-gray-900  text-sm focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block mb-1">Gender*</label>
                      <select
                        value={regGender}
                        onChange={(e) => setRegGender(e.target.value)}
                        className="block w-full px-3 py-2 border border-gray-300 bg-white rounded-lg text-gray-900  text-sm focus:outline-none"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block mb-1">Contact Phone*</label>
                    <input
                      type="text"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="555-0199 (Unchecked format)"
                      className="block w-full px-3 py-2 border border-gray-300 bg-white rounded-lg text-gray-900  text-sm focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block mb-1">Email Address</label>
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="bruce@wayne.com"
                      className="block w-full px-3 py-2 border border-gray-300 bg-white rounded-lg text-gray-900  text-sm focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block mb-1">Medical Anamnesis / History (Can be left blank)</label>
                    <textarea
                      value={regHistory}
                      onChange={(e) => setRegHistory(e.target.value)}
                      placeholder="E.g. cardiovascular risks, asthma..."
                      rows="3"
                      className="block w-full px-3 py-2 border border-gray-300 bg-white rounded-lg text-gray-900  text-sm focus:outline-none"
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    className="glow-btn w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm rounded-lg shadow-md transition-colors duration-300 mt-2"
                  >
                    Register Patient Record
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ==============================================================
            TAB: SCHEDULING / BOOKING & CHECKIN (RECEPTIONIST & ADMIN)
            ============================================================== */}
        {activeTab === 'book' && (
          <div className="grid gap-8 lg:grid-cols-2">
            {/* Book Appointment Card */}
            <div className="glass p-6 rounded-2xl shadow-md border border-gray-200">
              <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2 mb-4">
                <CalendarDays className="h-5 w-5 text-indigo-600" />
                Schedule Appointment Slot
              </h3>

              {bookingMessage && (
                <div className={`p-3 text-sm rounded-lg mb-4 ${bookingMessage.startsWith('Success') ? 'bg-indigo-50 text-indigo-600 border border-indigo-200' : 'bg-rose-500/15 text-rose-600 border border-rose-500/20'}`}>
                  {bookingMessage}
                </div>
              )}

              <form onSubmit={handleBookAppointment} className="space-y-4 text-xs font-semibold text-gray-700">
                <div>
                  <label className="block mb-1">Select Registered Patient*</label>
                  <select
                    required
                    value={bookingPatientId}
                    onChange={(e) => setBookingPatientId(e.target.value)}
                    className="block w-full px-3 py-2 border border-gray-300 bg-white rounded-lg text-gray-900  text-sm focus:outline-none"
                  >
                    <option value="">-- Choose Patient --</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>{p.name} ({p.phoneNumber})</option>
                    ))}
                  </select>
                  <span className="text-xxs text-gray-400 block mt-1">If client is missing, register them in the Directory tab first.</span>
                </div>

                <div>
                  <label className="block mb-1">Select Physician*</label>
                  <select
                    required
                    value={bookingDoctorId}
                    onChange={(e) => setBookingDoctorId(e.target.value)}
                    className="block w-full px-3 py-2 border border-gray-300 bg-white rounded-lg text-gray-900  text-sm focus:outline-none"
                  >
                    <option value="">-- Choose Physician --</option>
                    {doctorsList.map(d => (
                      <option key={d.id} value={d.id}>{d.name} - {d.specialization} (${d.consultationFee})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block mb-1">Appointment Date & Time*</label>
                  <input
                    type="datetime-local"
                    required
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="block w-full px-3 py-2 border border-gray-300 bg-white rounded-lg text-gray-900  text-sm focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block mb-1">Consultation Objective / Reason</label>
                  <input
                    type="text"
                    value={bookingReason}
                    onChange={(e) => setBookingReason(e.target.value)}
                    placeholder="Regular diagnostic review, suture removal..."
                    className="block w-full px-3 py-2 border border-gray-300 bg-white rounded-lg text-gray-900  text-sm focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="glow-btn w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm rounded-lg shadow-md transition-colors duration-300 mt-2"
                >
                  Book Appointment Slot
                </button>
              </form>
            </div>

            {/* Quick Walkin Checkin Token Board */}
            <div className="glass p-6 rounded-2xl shadow-md border border-gray-200">
              <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2 mb-4">
                <Activity className="h-5 w-5 text-indigo-600" />
                Active Direct Queue Check-In
              </h3>
              <p className="text-xs text-gray-500 mb-6 font-semibold">
                Generate an immediate waiting token for a direct walk-in patient. Allocates active positions under selected practitioners.
              </p>

              <div className="space-y-6">
                <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50 text-gray-700 text-xs leading-5">
                  <strong>Token Generation Engine Note:</strong> Direct arrivals bypass appointments. The token engine automatically fetches the current days maximum token size and increments. 
                  <span className="block mt-1 font-bold text-rose-600 uppercase tracking-wide">Warning: Vulnerable to check-in race conditions!</span>
                </div>

                <div className="space-y-4 text-xs font-semibold text-gray-700">
                  <div>
                    <label className="block mb-1">Select Walk-in Patient*</label>
                    <select
                      value={walkinPatientId}
                      onChange={(e) => setWalkinPatientId(e.target.value)}
                      className="block w-full px-3 py-2 border border-gray-300 bg-white rounded-lg text-gray-900  text-sm focus:outline-none"
                    >
                      <option value="">-- Choose Patient --</option>
                      {patients.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block mb-1">Assign Physician*</label>
                    <select
                      value={walkinDoctorId}
                      onChange={(e) => setWalkinDoctorId(e.target.value)}
                      className="block w-full px-3 py-2 border border-gray-300 bg-white rounded-lg text-gray-900  text-sm focus:outline-none"
                    >
                      <option value="">-- Choose Physician --</option>
                      {doctorsList.map(d => (
                        <option key={d.id} value={d.id}>{d.name} ({d.specialization})</option>
                      ))}
                    </select>
                  </div>

                  <button
                    onClick={() => {
                      if (!walkinPatientId || !walkinDoctorId) {
                        alert('Select both a patient and a doctor before generating a token.');
                        return;
                      }
                      handleQueueCheckin(walkinPatientId, walkinDoctorId);
                      setWalkinPatientId('');
                      setWalkinDoctorId('');
                    }}
                    disabled={!walkinPatientId || !walkinDoctorId}
                    className="glow-btn w-full py-2.5 font-extrabold text-sm rounded-lg shadow-md transition-colors duration-300 mt-2 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Generate Live Token
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==============================================================
            TAB: DOCTOR WORKLIST - APPOINTMENTS (DOCTOR ROLE)
            ============================================================== */}
        {activeTab === 'appointments' && (
          <div className="space-y-6">
            <div className="glass p-6 rounded-2xl border border-gray-200 shadow-md">
              <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2 mb-4">
                <CalendarDays className="h-5 w-5 text-indigo-600" />
                Scheduled Daily Bookings List
              </h3>

              {doctorAppointments.filter((app) => app.reason !== 'Walk-in visit').length === 0 ? (
                <p className="text-center py-6 text-gray-400 text-sm">No appointments scheduled for you today.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-sm text-left">
                    <thead>
                      <tr className="text-gray-400 uppercase tracking-widest text-xxs font-bold border-b border-gray-200">
                        <th className="pb-3">Time</th>
                        <th className="pb-3">Patient</th>
                        <th className="pb-3">Consultation Reason</th>
                        <th className="pb-3">Status</th>
                        <th className="pb-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {doctorAppointments.filter((app) => app.reason !== 'Walk-in visit').map((app) => (
                        <tr key={app.id} className="hover:bg-gray-50 transition-colors">
                          <td className="py-3.5 font-mono font-bold text-gray-900">
                            {new Date(app.appointmentDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td className="py-3.5">
                            <button
                              onClick={() => setSelectedPatientHistory(app.patient)}
                              className="font-bold text-indigo-600 hover:underline hover:text-indigo-700 transition-colors"
                            >
                              {app.patient ? app.patient.name : 'Unknown Patient'}
                            </button>
                            <span className="block text-xxs text-gray-400 mt-0.5">Age: {app.patient?.age}</span>
                            {app.patient?.id && (
                              <Link
                                href={`/patients/${app.patient.id}/history-records`}
                                className="block text-xxs text-indigo-500 hover:underline mt-0.5 font-semibold"
                              >
                                Full History →
                              </Link>
                            )}
                          </td>
                          <td className="py-3.5 text-gray-500 font-semibold">{app.reason || 'None provided'}</td>
                          <td className="py-3.5">
                            <span className={`inline-flex px-2 py-0.5 rounded text-xxs font-extrabold tracking-wide uppercase ${app.status === 'COMPLETED' ? 'bg-indigo-50 text-indigo-600' : app.status === 'CANCELLED' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'}`}>
                              {app.status}
                            </span>
                          </td>
                          <td className="py-3.5 text-right space-x-2">
                            {app.status === 'PENDING' && (
                              <>
                                <button
                                  onClick={() => {
                                    const matchedDoc = doctorsList.find(d => d.userId === user.id);
                                    if (!matchedDoc) { alert('Doctor profile not linked to your account.'); return; }
                                    handleQueueCheckin(app.patientId, matchedDoc.id, app.id);
                                  }}
                                  className="text-xxs px-2.5 py-1 rounded bg-indigo-50 text-indigo-600 font-extrabold hover:bg-indigo-600 hover:text-white transition-colors"
                                  title="Generate a queue token for this patient to come see you today"
                                >
                                  Add to Queue
                                </button>
                                <button
                                  onClick={() => handleCompleteAppointment(app.id)}
                                  className="text-xxs px-2.5 py-1 rounded bg-gray-100 text-gray-700 font-extrabold hover:bg-indigo-600 hover:text-white transition-colors"
                                  title="Mark this appointment completed without queue (e.g. phone consultation)"
                                >
                                  Complete
                                </button>
                              </>
                            )}
                            {app.status === 'COMPLETED' && (
                              <span className="text-xxs text-indigo-600 font-bold">Consulted ✓</span>
                            )}
                            {app.status === 'CANCELLED' && (
                              <span className="text-xxs text-rose-600 font-bold">Cancelled</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Patient Clinical History Modal Display */}
            {selectedPatientHistory && (
              <div className="glass p-6 rounded-2xl border border-gray-200 shadow-md space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-extrabold text-gray-900">
                      Medical Records: {selectedPatientHistory.name}
                    </h3>
                    <p className="text-xxs font-bold text-gray-400 uppercase tracking-widest mt-1">
                      Gender: {selectedPatientHistory.gender} | Contact: {selectedPatientHistory.phoneNumber}
                    </p>
                  </div>
                  <button 
                    onClick={() => setSelectedPatientHistory(null)}
                    className="text-xs font-bold text-gray-400 hover:text-gray-700"
                  >
                    Close
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-2">
                  <h4 className="font-bold text-gray-400 uppercase tracking-wider">Clinical Background Information</h4>
                  
                  {/* FRONTEND CRASH BUG:
                      Assuming medicalHistory is always populated. Accesses a method on a nullable property
                      without optional chaining! If medicalHistory is null (which is the case for Batman, Clark Kent, etc.),
                      this code throws: "Cannot read properties of null (reading 'toUpperCase')" and crashes the app! */}
                  <p className="text-gray-700 leading-5 text-sm font-semibold">
                    {/* PHASE 4: Frontend Memory & React Optimization | Issue No - 3: NULL Value Application Crash */}
                    {/* Avoid calling string methods on nullable medicalHistory; show a safe fallback instead. */}
                    {/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - */}
                    {(selectedPatientHistory.medicalHistory || 'No medical history recorded.').toUpperCase()}
                  </p>
                </div>

                <div className="pt-2 flex justify-between items-center text-xs">
                  {/* Incomplete Missing Route trigger -> will route to 404 page! */}
                  <Link 
                    href={`/patients/${selectedPatientHistory.id}/history-records`} 
                    className="text-indigo-600 font-extrabold hover:underline flex items-center gap-1"
                  >
                    View Diagnostic Reports Details (Legacy App)
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==============================================================
            TAB: DOCTOR ACTIVE CALLING QUEUE (DOCTOR ROLE)
            ============================================================== */}
        {activeTab === 'queue' && (
          <div className="glass p-6 rounded-2xl border border-gray-200 shadow-md">
            <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2 mb-4">
              <Clock className="h-5 w-5 text-indigo-600" />
              Active Operations Queue Controller
            </h3>
            <p className="text-xs text-gray-500 mb-6 font-semibold">
              Manage patient call sequences for live monitors. Update status from waiting to active calling.
            </p>

            {doctorQueue.filter((t) => t.status === 'WAITING' || t.status === 'CALLING').length === 0 ? (
              <p className="text-center py-6 text-gray-400 text-sm">No active patients in queue right now.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {doctorQueue
                  .filter((t) => t.status === 'WAITING' || t.status === 'CALLING')
                  .map((t) => (
                  <div
                    key={t.id}
                    className={`p-5 rounded-2xl border shadow-md relative overflow-hidden flex flex-col justify-between ${t.status === 'CALLING' ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 bg-gray-50'}`}
                  >
                    <div className="flex justify-between items-start">
                      <span className="text-2xl font-black text-gray-900">Token #{t.tokenNumber}</span>
                      <span className={`px-2 py-0.5 rounded text-xxs font-extrabold tracking-wide uppercase ${t.status === 'CALLING' ? 'bg-indigo-600 text-white' : t.status === 'COMPLETED' ? 'bg-indigo-50 text-indigo-600' : 'bg-amber-50 text-amber-600'}`}>
                        {t.status}
                      </span>
                    </div>

                    <div className="mt-4">
                      <h4 className="text-xs font-bold text-gray-900">{t.patient.name}</h4>
                      <p className="text-xxs text-gray-400 mt-0.5">Contact: {t.patient.phoneNumber}</p>
                    </div>

                    <div className="mt-6 flex gap-2">
                      {t.status === 'WAITING' && (
                        <button
                          onClick={() => handleUpdateQueueStatus(t.id, 'CALLING')}
                          className="flex-1 py-1.5 bg-indigo-600 text-white font-bold text-xxs rounded hover:bg-indigo-700 transition-colors"
                        >
                          Call Patient
                        </button>
                      )}
                      {t.status === 'CALLING' && (
                        <>
                          <button
                            onClick={() => handleUpdateQueueStatus(t.id, 'COMPLETED')}
                            className="flex-1 py-1.5 bg-indigo-600 text-white font-bold text-xxs rounded hover:bg-indigo-700 transition-colors"
                          >
                            Consulted
                          </button>
                          <button
                            onClick={() => handleUpdateQueueStatus(t.id, 'SKIPPED')}
                            className="flex-1 py-1.5 bg-rose-50 text-rose-600 font-bold text-xxs rounded hover:bg-rose-500 hover:text-white transition-colors"
                          >
                            Skip / No Show
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==============================================================
            TAB: SYSTEM REPORTS (ADMIN ROLE)
            ============================================================== */}
        {activeTab === 'reports' && (
          <div className="space-y-8">
            <div className="glass p-6 rounded-2xl border border-gray-200 shadow-md">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-indigo-600" />
                    Doctor Revenue & Operations Report
                  </h3>
                  <p className="text-xs text-gray-500 font-semibold mt-1">
                    System-wide practitioner performance audits. Computes completed bookings and potential sales.
                  </p>
                </div>
                <button
                  onClick={generateSystemReport}
                  disabled={adminReportLoading}
                  className="glow-btn px-4 py-2 bg-indigo-600 text-white font-extrabold text-xs rounded-lg shadow hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                  {adminReportLoading ? 'Aggregating...' : 'Load Doctor System Audit Report'}
                </button>
              </div>

              {adminReportLoading ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="pulse-loader">
                    <div></div>
                    <div></div>
                  </div>
                  <p className="mt-4 text-xs font-semibold text-gray-400 animate-pulse">
                    Executing sequential nested loop aggregates. Event loop is locked...
                  </p>
                </div>
              ) : !adminReportData ? (
                <div className="p-8 text-center bg-gray-50 rounded-xl text-gray-400 text-xs font-semibold border border-dashed border-gray-200 ">
                  Click the button above to load reports. Warning: Endpoint is extremely slow on larger doctor count tables!
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Reporting details benchmark */}
                  <div className="flex items-center gap-3 p-3 bg-amber-500/10 text-gray-700 text-xs rounded-lg border border-amber-500/20 leading-5">
                    <Clock className="h-5 w-5 text-amber-500 shrink-0" />
                    <div>
                      <strong>Performance Diagnostic:</strong> API execution resolved in{' '}
                      <span className="font-bold text-amber-500">{adminReportData.timeTakenMs} ms</span>. 
                      Sequential nested database calls loops reduce throughput. Optimization using Promise.all or single join aggregate is required.
                    </div>
                  </div>

                  {/* Summary widgets */}
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl">
                      <span className="text-xxs uppercase tracking-wider text-gray-400 font-bold">Total Physicians</span>
                      <h4 className="text-2xl font-black text-gray-900 mt-1">{adminReportData.data.length}</h4>
                    </div>
                    <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl">
                      <span className="text-xxs uppercase tracking-wider text-gray-400 font-bold">Sum appointments</span>
                      <h4 className="text-2xl font-black text-gray-900 mt-1">
                        {adminReportData.data.reduce((sum, item) => sum + item.totalAppointments, 0)}
                      </h4>
                    </div>
                    <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl">
                      <span className="text-xxs uppercase tracking-wider text-gray-400 font-bold">Total Sales ($)</span>
                      <h4 className="text-2xl font-black text-indigo-600 mt-1">
                        ${adminReportData.data.reduce((sum, item) => sum + item.revenue, 0)}
                      </h4>
                    </div>
                  </div>

                  {/* Table representation */}
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 text-sm text-left">
                      <thead>
                        <tr className="text-gray-400 uppercase tracking-widest text-xxs font-bold border-b border-gray-200">
                          <th className="pb-3">Doctor</th>
                          <th className="pb-3">Department</th>
                          <th className="pb-3 text-center">Consultations</th>
                          <th className="pb-3 text-center">Today Queue</th>
                          <th className="pb-3 text-right">Revenue</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {adminReportData.data.map((item) => (
                          <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                            <td className="py-3.5 font-bold text-gray-900">
                              {item.name}
                              <span className="block text-xxs text-indigo-600 font-semibold uppercase mt-0.5">{item.specialization}</span>
                            </td>
                            <td className="py-3.5 text-gray-500">{item.department}</td>
                            <td className="py-3.5 text-center text-gray-500">
                              {item.completedAppointments} Completed / {item.totalAppointments} Total
                            </td>
                            <td className="py-3.5 text-center font-bold text-gray-900">{item.todayQueueSize} in queue</td>
                            <td className="py-3.5 text-right font-bold text-indigo-600">${item.revenue}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==============================================================
            TAB: PHYSICIAN REGISTRY (ADMIN ROLE)
            ============================================================== */}
        {activeTab === 'physicians' && (
          <div className="glass p-6 rounded-2xl border border-gray-200 shadow-md space-y-6">
            <div>
              <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                <Award className="h-5 w-5 text-indigo-600" />
                Staff Physicians Registry Lookup
              </h3>
              <p className="text-xs text-gray-500 font-semibold mt-1">
                Search and view physician records.
              </p>
            </div>

            <div className="flex gap-4">
              <div className="relative flex-1 rounded-lg shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Search className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  value={adminSearchQuery}
                  onChange={(e) => setAdminSearchQuery(e.target.value)}
                  placeholder="Search physician by name..."
                  className="block w-full pl-9 pr-3 py-2 border border-gray-300 bg-white rounded-lg text-gray-900  focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                />
              </div>

              <button
                onClick={searchPhysiciansAdmin}
                className="glow-btn px-5 py-2 font-bold text-xs rounded-lg transition-colors"
              >
                Search Physicians
              </button>
            </div>

            {/* Doctors Result List */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {doctorsList.map((doc) => (
                <div
                  key={doc.id}
                  className="p-5 rounded-2xl border border-gray-200 bg-gray-50 flex flex-col justify-between"
                >
                  <div>
                    <span className="inline-flex px-2 py-0.5 rounded text-xxs font-extrabold tracking-wide uppercase bg-indigo-50 text-indigo-600 mb-2">
                      {doc.department}
                    </span>
                    <h4 className="font-extrabold text-gray-900">{doc.name}</h4>
                    <p className="text-xs text-gray-400 mt-0.5">{doc.specialization}</p>
                  </div>
                  <div className="mt-6 pt-3 border-t border-gray-200/80 flex justify-between items-center text-xs font-semibold text-gray-500">
                    <span>Exp: {doc.experience} yrs</span>
                    <span className="font-bold text-indigo-600">Fee: ${doc.consultationFee}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
