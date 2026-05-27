import React from 'react';
import { 
  Smile, Meh, Frown, Users, Calendar, Award, TrendingUp, AlertTriangle, MessageSquare, ListCollapse, LogOut, ArrowRight, UserPlus 
} from 'lucide-react';
import { MoodRecord, MoodType } from '../types';

interface AdminDashboardProps {
  records: MoodRecord[];
  onNavigateToTab: (tab: 'dashboard' | 'analytics' | 'history' | 'monthly') => void;
  onLogout: () => void;
}

export default function AdminDashboard({ records, onNavigateToTab, onLogout }: AdminDashboardProps) {
  
  function getTodayISOString() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  const todayStr = getTodayISOString();

  // 1. Calculations: Submissions
  const todaySubmissions = records.filter(r => r.date === todayStr);
  const totalSubmissions = records.length;

  // Let's filter records of the last 7 days for the "current week" snapshot
  const getDaysAgo = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d;
  };
  const sevenDaysAgo = getDaysAgo(7);
  const recentWeekSubmissions = records.filter(r => {
    const recDate = new Date(r.date);
    return recDate >= sevenDaysAgo;
  });

  // Mood distributions (all time or recent week)
  const computeDistribution = (setOfRecords: MoodRecord[]) => {
    const total = setOfRecords.length || 1;
    const happy = setOfRecords.filter(r => r.mood === 'happy').length;
    const normal = setOfRecords.filter(r => r.mood === 'normal').length;
    const unhappy = setOfRecords.filter(r => r.mood === 'unhappy').length;

    return {
      happyCount: happy,
      normalCount: normal,
      unhappyCount: unhappy,
      happyPct: Math.round((happy / total) * 100),
      normalPct: Math.round((normal / total) * 100),
      unhappyPct: Math.round((unhappy / total) * 100),
      positivityScore: Math.round(((happy + normal * 0.5) / total) * 100)
    };
  };

  const allDistribution = computeDistribution(records);
  const weekDistribution = computeDistribution(recentWeekSubmissions);

  // Most Selected Mood of the Week
  const getMostSelectedMood = (setOfRecords: MoodRecord[]) => {
    if (setOfRecords.length === 0) return { mood: 'No Data', count: 0, emoji: 'ℹ️' };
    const happy = setOfRecords.filter(r => r.mood === 'happy').length;
    const normal = setOfRecords.filter(r => r.mood === 'normal').length;
    const unhappy = setOfRecords.filter(r => r.mood === 'unhappy').length;

    const max = Math.max(happy, normal, unhappy);
    if (max === happy) return { mood: 'happy', count: happy, emoji: '😊' };
    if (max === normal) return { mood: 'normal', count: normal, emoji: '😐' };
    return { mood: 'unhappy', count: unhappy, emoji: '😔' };
  };

  const weekMostSelected = getMostSelectedMood(recentWeekSubmissions);

  // Recent 5 live submissions
  const sortedRecentSubmissions = [...records]
    .sort((a, b) => {
      const dateTimeA = new Date(`${a.date}T${a.time}`);
      const dateTimeB = new Date(`${b.date}T${b.time}`);
      return dateTimeB.getTime() - dateTimeA.getTime();
    })
    .slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Welcome Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-brand-secondary-dark text-white p-8 soft-shadow">
        {/* Abstract graphics */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-brand-primary-light/10 rounded-full filter blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-brand-primary/10 rounded-full filter blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-2xl flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-brand-primary/30 text-brand-primary-light border border-brand-primary-light/20 mb-4 font-sans">
              ✨ Workplace Sentiment Engine Active
            </span>
            <h1 className="font-display font-extrabold text-2xl md:text-3.5xl tracking-tight leading-tight">
              Manage Corporate Positivity & Empathy Index
            </h1>
            <p className="text-gray-300 text-sm mt-2 max-w-xl leading-relaxed">
              Understand how your teams feel in real-time. Use these diagnostic summaries to gauge workload stress, support cross-functional alignment, and celebrate high-energy cycles.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-4">
            <button
              onClick={() => onNavigateToTab('analytics')}
              className="px-5 py-2.5 rounded-xl font-display font-bold text-xs tracking-wider uppercase bg-brand-primary text-white hover:bg-brand-primary/90 transition-all flex items-center gap-1.5 shadow-md active:translate-y-px"
            >
              Analyze Trends <TrendingUp className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onNavigateToTab('history')}
              className="px-5 py-2.5 rounded-xl font-display font-bold text-xs tracking-wider uppercase border border-gray-500 text-gray-200 hover:bg-white/5 hover:text-white transition-all flex items-center gap-1.5"
            >
              Browse History <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* HIGHER METADATA snapshot grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Card 1: Submissions Today */}
        <div className="glass-card rounded-2xl p-6 soft-shadow transform hover:translate-y-[-2px] transition-all duration-300">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-brand-secondary uppercase tracking-widest font-sans">
                Submissions Today
              </p>
              <h3 className="font-display font-extrabold text-3xl text-brand-secondary-dark mt-2">
                {todaySubmissions.length}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-brand-primary-container/30 text-brand-primary flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-brand-secondary gap-1">
            <Calendar className="w-3.5 h-3.5 text-brand-primary" />
            <span>Date: <span className="font-bold text-brand-secondary-dark">{todayStr}</span></span>
          </div>
        </div>

        {/* Card 2: Recent 7 Days Submissions */}
        <div className="glass-card rounded-2xl p-6 soft-shadow transform hover:translate-y-[-2px] transition-all duration-300">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-brand-secondary uppercase tracking-widest font-sans">
                Active Weekly Votes
              </p>
              <h3 className="font-display font-extrabold text-3xl text-brand-secondary-dark mt-2">
                {recentWeekSubmissions.length}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-sky-800 gap-1 font-sans">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Avg {Math.round(recentWeekSubmissions.length / 5)} votes per weekday</span>
          </div>
        </div>

        {/* Card 3: Positivity Index */}
        <div className="glass-card rounded-2xl p-6 soft-shadow transform hover:translate-y-0.5 transition-all duration-300">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-brand-secondary uppercase tracking-widest font-sans">
                Positivity Index
              </p>
              <h3 className="font-display font-extrabold text-3xl text-brand-primary mt-2">
                {weekDistribution.positivityScore}%
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-brand-primary-container/30 text-brand-primary flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            {/* Visual tiny bar indicator */}
            <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-brand-primary h-full transition-all duration-500" 
                style={{ width: `${weekDistribution.positivityScore}%` }}
              />
            </div>
            <span className="text-[10px] text-brand-secondary mt-1 block">Based on last 7 days of reports</span>
          </div>
        </div>

        {/* Card 4: Most Elected Mood */}
        <div className="glass-card rounded-2xl p-6 soft-shadow transform hover:translate-y-[-2px] transition-all duration-300">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-brand-secondary uppercase tracking-widest font-sans">
                Weekly Peak Mood
              </p>
              <h3 className="font-display font-extrabold text-2.5xl text-brand-secondary-dark mt-2.5 capitalize flex items-center gap-1.5">
                {weekMostSelected.emoji} <span className="text-xl md:text-2xl">{weekMostSelected.mood}</span>
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center">
              <Smile className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[10px] text-brand-secondary mt-4">
            Logged {weekMostSelected.count} times in current tracking window
          </p>
        </div>

      </div>

      {/* INDIVIDUAL DISTRIBUTION SNAPSHOTS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Happy Breakdown Card */}
        <div className="glass-card rounded-2xl p-6 border-t-4 border-brand-primary/60 soft-shadow text-left">
          <div className="flex items-center gap-3 justify-between">
            <div className="flex items-center gap-2">
              <span className="text-3xl">😊</span>
              <h4 className="font-display font-extrabold text-brand-secondary-dark">Happy State</h4>
            </div>
            <span className="bg-brand-primary-container text-brand-primary font-bold text-xs font-mono py-1 px-2.5 rounded-full">
              {allDistribution.happyPct}%
            </span>
          </div>
          <div className="mt-4 space-y-1">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-brand-secondary">All-Time Counts</span>
              <span className="text-sm font-bold text-brand-secondary-dark">{allDistribution.happyCount} logs</span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-brand-secondary">Weekly Counts</span>
              <span className="text-sm font-semibold text-emerald-900">{weekDistribution.happyCount} logs</span>
            </div>
          </div>
        </div>

        {/* Normal Breakdown Card */}
        <div className="glass-card rounded-2xl p-6 border-t-4 border-brand-accent/60 soft-shadow text-left">
          <div className="flex items-center gap-3 justify-between">
            <div className="flex items-center gap-2">
              <span className="text-3xl">😐</span>
              <h4 className="font-display font-extrabold text-brand-secondary-dark">Normal State</h4>
            </div>
            <span className="bg-brand-accent-container text-amber-800 font-bold text-xs font-mono py-1 px-2.5 rounded-full">
              {allDistribution.normalPct}%
            </span>
          </div>
          <div className="mt-4 space-y-1">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-brand-secondary">All-Time Counts</span>
              <span className="text-sm font-bold text-brand-secondary-dark">{allDistribution.normalCount} logs</span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-brand-secondary">Weekly Counts</span>
              <span className="text-sm font-semibold text-amber-900">{weekDistribution.normalCount} logs</span>
            </div>
          </div>
        </div>

        {/* Unhappy Breakdown Card */}
        <div className="glass-card rounded-2xl p-6 border-t-4 border-brand-error/60 soft-shadow text-left">
          <div className="flex items-center gap-3 justify-between">
            <div className="flex items-center gap-2">
              <span className="text-3xl">😔</span>
              <h4 className="font-display font-extrabold text-brand-secondary-dark">Unhappy State</h4>
            </div>
            <span className="bg-brand-error-container text-brand-error font-bold text-xs font-mono py-1 px-2.5 rounded-full">
              {allDistribution.unhappyPct}%
            </span>
          </div>
          <div className="mt-4 space-y-1">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-brand-secondary">All-Time Counts</span>
              <span className="text-sm font-bold text-brand-secondary-dark">{allDistribution.unhappyCount} logs</span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-brand-secondary">Weekly Counts</span>
              <span className="text-sm font-semibold text-rose-900">{weekDistribution.unhappyCount} logs</span>
            </div>
          </div>
        </div>

      </div>

      {/* FEED & SNAPSHOT COMBINATION BLOCK */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 text-left">
        
        {/* Recent Live Activity Feed */}
        <div className="glass-card rounded-2xl p-6 soft-shadow flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-5">
              <h3 className="font-display font-extrabold text-lg text-brand-secondary-dark flex items-center gap-2">
                <ListCollapse className="w-5 h-5 text-brand-primary" /> Active Live Pulse Feed
              </h3>
              <span className="text-xs bg-slate-100 text-slate-500 py-0.5 px-2.5 rounded-md font-medium">
                Latest 5 entries
              </span>
            </div>

            <div className="divide-y divide-gray-100 space-y-4">
              {sortedRecentSubmissions.length === 0 ? (
                <div className="py-12 text-center text-sm text-brand-secondary">
                  No submissions yet. Use the voting mini-app to seed live entries!
                </div>
              ) : (
                sortedRecentSubmissions.map((rec) => (
                  <div key={rec.id} className="pt-4 first:pt-0 flex items-start gap-4 hover:bg-slate-50/20 p-2 rounded-xl transition-colors">
                    {/* Mood indicator background */}
                    <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 text-xl border ${
                      rec.mood === 'happy' ? 'bg-brand-primary-container/30 border-brand-primary-light/10' :
                      rec.mood === 'normal' ? 'bg-amber-55/30 border-yellow-250' :
                      'bg-brand-error-container/30 border-brand-error-light/10'
                    }`}>
                      {rec.emoji}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold text-brand-secondary-dark truncate">
                          {rec.employeeName}
                        </p>
                        <span className="text-[10px] text-gray-400 font-mono">
                          {rec.date} @ {rec.time}
                        </span>
                      </div>
                      
                      <div className="mt-1 flex items-center gap-2">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                          rec.mood === 'happy' ? 'bg-brand-primary-container text-brand-primary' :
                          rec.mood === 'normal' ? 'bg-brand-accent-container text-amber-800' :
                          'bg-brand-error-container text-brand-error'
                        }`}>
                          {rec.mood}
                        </span>
                        
                        {rec.note ? (
                          <p className="text-xs text-brand-secondary truncate flex items-center gap-1 italic max-w-sm">
                            <MessageSquare className="w-3 h-3 text-gray-400 shrink-0" /> "{rec.note}"
                          </p>
                        ) : (
                          <span className="text-[10px] text-gray-300 italic">No optional explanation written</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-gray-100 flex justify-end">
            <button
              onClick={() => onNavigateToTab('history')}
              className="font-display font-bold text-xs text-brand-primary hover:text-brand-primary/80 transition-all flex items-center gap-1 uppercase tracking-wider"
            >
              Browse Complete Database <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Insight Diagnosis Panel */}
        <div className="glass-card rounded-2xl p-6 soft-shadow flex flex-col justify-between">
          <div>
            <h3 className="font-display font-extrabold text-lg text-brand-secondary-dark flex items-center gap-2 mb-4">
              <AlertTriangle className="w-5 h-5 text-brand-accent" /> Emotional Risk Assessor (All-Time)
            </h3>

            <p className="text-xs text-brand-secondary mb-5 leading-relaxed">
              We proactively check for workplace burnout triggers based on unhappy or silent logs. Real-time patterns indicate:
            </p>

            <div className="space-y-4 font-sans">
              
              {/* Positivity Metric Bar */}
              <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-100">
                <div className="flex justify-between text-xs font-semibold text-emerald-950 mb-1">
                  <span>General Roster Positivity</span>
                  <span>{allDistribution.positivityScore}%</span>
                </div>
                <div className="w-full bg-emerald-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-brand-primary h-full" style={{ width: `${allDistribution.positivityScore}%` }} />
                </div>
                <p className="text-[10px] text-emerald-800 mt-2 leading-normal">
                  Our system evaluates this score based on Happy and Normal weightings. Over 70% indicates a supportive work environment.
                </p>
              </div>

              {/* Stress Flag Alert */}
              {allDistribution.unhappyPct >= 20 ? (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-100 text-rose-950 flex gap-3">
                  <AlertTriangle className="w-5 h-5 text-brand-error shrink-0 mt-0.5 animate-bounce" />
                  <div className="text-xs">
                    <p className="font-bold">Elevated Burnout Flag</p>
                    <p className="text-rose-800/90 mt-1 leading-normal">
                      Unhappy notes account for <span className="font-bold">{allDistribution.unhappyPct}%</span> of overall employee logs. We advise scheduling a general alignment catchup to clarify outstanding roadblocks.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 text-blue-950 flex gap-3">
                  <Award className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-bold">Stable Roster Sentiment</p>
                    <p className="text-blue-800/90 mt-1 leading-normal">
                      Burnout triggers remain low (unhappy records are below 20%). Keep facilitating structured feedback cycles.
                    </p>
                  </div>
                </div>
              )}

              {/* Roster Activity Note */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/60 text-slate-900">
                <div className="flex items-center gap-1.5 font-bold text-xs text-brand-secondary-dark">
                  <UserPlus className="w-4 h-4 text-brand-primary" /> Roster Sync Notice
                </div>
                <p className="text-[10px] text-brand-secondary mt-1.5 leading-normal">
                  All active team member metadata logs locally on your machine. This lightweight workspace minimizes server and network dependency during standard operations.
                </p>
              </div>

            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-gray-100 flex items-center justify-between">
            <span className="text-[10px] text-slate-400 font-mono">
              Last synced: Just Now
            </span>
            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1 text-xs font-bold text-brand-error/95 hover:text-brand-error transition-all"
            >
              <LogOut className="w-4 h-4" /> Secure Log Out
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
