import React, { useState, useEffect } from 'react';
import { 
  Smile, LayoutDashboard, User, Lock, PieChart, History, Database, Sparkles, LogOut, AppWindow, ShieldCheck, HeartPulse, CalendarDays
} from 'lucide-react';
import { MoodRecord } from './types';
import EmployeeApp from './components/EmployeeApp';
import AdminLogin from './components/AdminLogin';
import AdminDashboard from './components/AdminDashboard';
import WeeklyAnalytics from './components/WeeklyAnalytics';
import MoodHistory from './components/MoodHistory';
import MonthlySummary from './components/MonthlySummary';
import { generateSeedRecords } from './mockData';

export default function App() {
  // Mode switcher: 'employee' or 'admin'
  const [currentMode, setCurrentMode] = useState<'employee' | 'admin'>('employee');
  
  // Admin sidebar tab: 'dashboard', 'analytics', 'history', 'monthly'
  const [adminTab, setAdminTab] = useState<'dashboard' | 'analytics' | 'history' | 'monthly'>('dashboard');
  
  // Admin Authentication State
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('emosync_admin_session') === 'active';
  });

  // Mood Records in local storage
  const [records, setRecords] = useState<MoodRecord[]>([]);

  // 1. Initial Load: Read or initialize records with Seed Data if empty
  useEffect(() => {
    const stored = localStorage.getItem('emosync_records');
    if (stored) {
      try {
        setRecords(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to parse stored records', e);
        // Fallback to seed data on corruption
        const seed = generateSeedRecords();
        setRecords(seed);
        localStorage.setItem('emosync_records', JSON.stringify(seed));
      }
    } else {
      // No data found -> Inject high-fidelity mock data!
      const seed = generateSeedRecords();
      setRecords(seed);
      localStorage.setItem('emosync_records', JSON.stringify(seed));
    }
  }, []);
    // Save records both to state and local storage
    const handleSaveRecords = (updated: MoodRecord[]) => {
      setRecords(updated);
      localStorage.setItem('emosync_records', JSON.stringify(updated));
    };

  // Admin Login handlers
  const handleAdminSuccess = () => {
    setIsAdminLoggedIn(true);
    localStorage.setItem('emosync_admin_session', 'active');
    setAdminTab('dashboard');
  };

  const handleAdminLogout = () => {
    setIsAdminLoggedIn(false);
    localStorage.removeItem('emosync_admin_session');
  };

  // Record deletions (called from database registry log)
  const handleDeleteRecord = (id: string) => {
    const updated = records.filter(r => r.id !== id);
    handleSaveRecords(updated);
  };

  // Wipe database
  const handleClearAllRecords = () => {
    handleSaveRecords([]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg select-none">
      
      {/* 1. TOP GLOBAL APPLICATION BAR / MODE SWITCHER */}
      <header className="sticky top-0 z-40 bg-white/70 backdrop-blur-md border-b border-gray-100 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-brand-primary rounded-xl flex items-center justify-center text-white font-extrabold shadow-sm shadow-brand-primary/50 relative overflow-hidden">
              <span className="text-xl">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 128 128"><path fill="#40E772" d="M98.89 36.51c1.23 0 2.24-1 2.24-2.24V17.55c0-1.24-1.01-2.24-2.24-2.24H29.1c-1.24 0-2.24 1-2.24 2.24v100.97c0 1.24 1 2.24 2.24 2.24h69.8c1.23 0 2.24-1 2.24-2.24V101.8c0-1.24-1.01-2.24-2.24-2.24H53.24V77.51h35.12c1.23 0 2.24-1 2.24-2.24V58.55c0-1.24-1.01-2.24-2.24-2.24H53.24v-19.8z"/></svg>
              </span>
              <div className="absolute inset-0 bg-white/10" />
            </div>
            <div>
              <h1 className="font-display font-black text-xl text-brand-secondary-dark tracking-tight flex items-center gap-1.5">
                EmoSync
              </h1>
              <p className="text-[10px] text-brand-secondary/80 font-medium tracking-wide">
                Employee Emotional Alignment & Sentiment Tracker
              </p>
            </div>
          </div>

          {/* SIMULATOR SELECTOR TABS */}
          <div className="flex items-center p-1 bg-gray-100 rounded-xl border border-gray-200/50">
            <button
              onClick={() => setCurrentMode('employee')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                currentMode === 'employee'
                  ? 'bg-white text-brand-primary shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <AppWindow className="w-3.5 h-3.5" />
              Employee Mini-App
            </button>
            <button
              onClick={() => setCurrentMode('admin')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                currentMode === 'admin'
                  ? 'bg-white text-brand-secondary-dark shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              HR Admin Panel
              {isAdminLoggedIn && (
                <span className="w-1.5 h-1.5 rounded-full bg-brand-primary animate-ping" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* 2. CHIEF MAIN FRAME WORKSPACE */}
      <main className="flex-1 w-full max-w-7xl mx-auto flex flex-col md:flex-row gap-6 p-4 md:p-6 lg:p-8">
        
        {/* If Mode is Employee Mini-app */}
        {currentMode === 'employee' && (
          <div className="w-full">
            <EmployeeApp 
              records={records} 
              onSaveRecords={handleSaveRecords} 
              onNavigateToAdmin={() => {
                setCurrentMode('admin');
                setAdminTab('dashboard');
              }}
            />
          </div>
        )}

        {/* If Mode is HR Admin Panel */}
        {currentMode === 'admin' && (
          <>
            {!isAdminLoggedIn ? (
              <div className="w-full">
                <AdminLogin onLoginSuccess={handleAdminSuccess} />
              </div>
            ) : (
              // FULLY INTEGRATED HR DASHBOARD WRAPPER WITH COMPREHENSIVE SIDEBAR
              <div className="w-full flex flex-col lg:flex-row gap-8">
                
                {/* Fixed-Fluid Sidebar */}
                <aside className="w-full lg:w-64 shrink-0">
                  <div className="glass-card shadow-lg rounded-2xl p-5 border border-white/60 text-left space-y-6">
                    <div>
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-brand-primary" />
                        <h2 className="font-display font-extrabold text-sm text-brand-secondary-dark uppercase tracking-wider">
                          HR Console
                        </h2>
                      </div>
                      <p className="text-[10px] text-brand-secondary mt-1">
                        Signed in as <span className="font-bold">Admin Team</span>
                      </p>
                    </div>

                    <nav className="space-y-1">
                      {/* Dashboard Overview */}
                      <button
                        onClick={() => setAdminTab('dashboard')}
                        className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-bold transition-all ${
                          adminTab === 'dashboard'
                            ? 'bg-brand-primary-container text-brand-primary'
                            : 'text-brand-secondary hover:bg-slate-50 hover:text-brand-secondary-dark'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <LayoutDashboard className="w-4 h-4" />
                          Overview Home
                        </span>
                      </button>

                      {/* Weekly Analytics */}
                      <button
                        onClick={() => setAdminTab('analytics')}
                        className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-bold transition-all ${
                          adminTab === 'analytics'
                            ? 'bg-brand-primary-container text-brand-primary'
                            : 'text-brand-secondary hover:bg-slate-50 hover:text-brand-secondary-dark'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <PieChart className="w-4 h-4" />
                          Weekly Analytics
                        </span>
                      </button>

                      {/* Monthly Summary */}
                      <button
                        onClick={() => setAdminTab('monthly')}
                        className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-bold transition-all ${
                          adminTab === 'monthly'
                            ? 'bg-brand-primary-container text-brand-primary'
                            : 'text-brand-secondary hover:bg-slate-50 hover:text-brand-secondary-dark'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <CalendarDays className="w-4 h-4" />
                          Monthly Summary
                        </span>
                      </button>

                      {/* Mood Database History */}
                      <button
                        onClick={() => setAdminTab('history')}
                        className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-bold transition-all ${
                          adminTab === 'history'
                            ? 'bg-brand-primary-container text-brand-primary'
                            : 'text-brand-secondary hover:bg-slate-50 hover:text-brand-secondary-dark'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Database className="w-4 h-4" />
                          Mood Database
                        </span>
                        <span className="bg-slate-100 font-mono text-[9px] py-0.5 px-2 rounded text-slate-500">
                          {records.length}
                        </span>
                      </button>
                    </nav>

                    <div className="pt-4 border-t border-gray-150">
                      <button
                        onClick={handleAdminLogout}
                        className="w-full flex items-center gap-2 p-2.5 rounded-xl text-xs font-bold text-brand-error hover:bg-brand-error-container/25 transition-all"
                      >
                        <LogOut className="w-4 h-4" />
                        Log Out Session
                      </button>
                    </div>

                    {/* Developer Note */}
                    <div className="p-3 bg-brand-primary-container/20 border border-brand-primary-container/30 rounded-xl text-[10px] text-emerald-950 font-sans leading-normal">
                      <div className="flex items-center gap-1 font-bold">
                        <Sparkles className="w-3 h-3 text-brand-primary" /> Active Sync
                      </div>
                      <p className="text-brand-secondary mt-1 font-medium">
                        Submitting new voter emojis in the <span className="underline font-bold">Employee App Tab</span> above updates this dashboard instantly!
                      </p>
                    </div>
                  </div>
                </aside>

                {/* Sub-view switcher based on admin selection */}
                <div className="flex-1 min-w-0">
                  {adminTab === 'dashboard' && (
                    <AdminDashboard 
                      records={records} 
                      onNavigateToTab={(tab) => setAdminTab(tab)} 
                      onLogout={handleAdminLogout}
                    />
                  )}
                  {adminTab === 'analytics' && (
                    <WeeklyAnalytics records={records} />
                  )}
                  {adminTab === 'monthly' && (
                    <MonthlySummary records={records} />
                  )}
                  {adminTab === 'history' && (
                    <MoodHistory 
                      records={records} 
                      onDeleteRecord={handleDeleteRecord} 
                      onClearAllRecords={handleClearAllRecords}
                    />
                  )}
                </div>

              </div>
            )}
          </>
        )}
      </main>

      {/* 3. STEADY PLATFORM FOOTER */}
      <footer className="bg-white border-t border-gray-100 py-6 px-6 text-center text-xs text-brand-secondary">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <p>© 2026 EmoSync Corporate Wellness Initiative. All rights saved in LocalStorage.</p>
          <div className="flex items-center gap-1 bg-emerald-50 text-brand-primary px-3 py-1 rounded-full font-semibold border border-emerald-100/65">
            <HeartPulse className="w-3.5 h-3.5" /> Empathetic Workplace Sentiment Active
          </div>
        </div>
      </footer>
    </div>
  );
}
