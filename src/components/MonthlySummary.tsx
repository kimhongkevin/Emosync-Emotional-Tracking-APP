import React, { useState, useMemo, useEffect } from 'react';
import { 
  CalendarDays, Filter, TrendingUp, TrendingDown, RefreshCw, Award, 
  Smile, Meh, Frown, MessageSquare, Info, ChevronRight, Download,
  Sparkles, AlertCircle
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { MoodRecord, MoodType } from '../types';

interface MonthlySummaryProps {
  records: MoodRecord[];
}

export default function MonthlySummary({ records }: MonthlySummaryProps) {
  // Filters
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');

  // Gemini states
  const [aiReport, setAiReport] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  // Parse Month Names
  const formatMonthName = (monthKey: string) => {
    if (!monthKey || monthKey.length < 7) return monthKey;
    const [year, month] = monthKey.split('-');
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const monthIdx = parseInt(month, 10) - 1;
    if (monthIdx >= 0 && monthIdx < 12) {
      return `${monthNames[monthIdx]} ${year}`;
    }
    return monthKey;
  };

  // Group and compile monthly statistics
  const monthlyStats = useMemo(() => {
    const monthlyGroups: Record<string, MoodRecord[]> = {};

    records.forEach(r => {
      const monthKey = r.date.substring(0, 7); // "YYYY-MM"
      if (!monthlyGroups[monthKey]) {
        monthlyGroups[monthKey] = [];
      }
      monthlyGroups[monthKey].push(r);
    });

    // Sort months chronologically reversed (newest first)
    const sortedMonthKeys = Object.keys(monthlyGroups).sort().reverse();

    // Map to stats structure
    return sortedMonthKeys.map((monthKey) => {
      const allMonthRecords = monthlyGroups[monthKey];
      
      // Calculate records by department to allow drill-downs
      const depts = Array.from(new Set(allMonthRecords.map(r => {
        // We look for any department indicator. Let's assume some records have or we can mock/fallback
        return 'all'; // Default
      })));

      const total = allMonthRecords.length;
      const happy = allMonthRecords.filter(r => r.mood === 'happy').length;
      const normal = allMonthRecords.filter(r => r.mood === 'normal').length;
      const unhappy = allMonthRecords.filter(r => r.mood === 'unhappy').length;

      // Consistent Positivity Score logic
      const positivityScore = total > 0 
        ? Math.round(((happy + normal * 0.5) / total) * 100) 
        : 0;

      return {
        monthKey,
        monthName: formatMonthName(monthKey),
        total,
        happy,
        normal,
        unhappy,
        positivityScore,
        records: allMonthRecords
      };
    });
  }, [records]);

  // Set initial month selected if not yet specified or if list updated
  const activeMonthKey = useMemo(() => {
    if (selectedMonth !== 'all') return selectedMonth;
    if (monthlyStats.length > 0) return monthlyStats[0].monthKey;
    return '';
  }, [selectedMonth, monthlyStats]);

  // Get current active month data
  const activeMonthData = useMemo(() => {
    return monthlyStats.find(m => m.monthKey === activeMonthKey);
  }, [monthlyStats, activeMonthKey]);

  // Sort and filter original records matching the active month + department
  const filteredRecords = useMemo(() => {
    if (!activeMonthData) return [];
    
    // Sort records descending by date & time
    return [...activeMonthData.records].sort((a, b) => {
      const dateTimeA = new Date(`${a.date}T${a.time}`);
      const dateTimeB = new Date(`${b.date}T${b.time}`);
      return dateTimeB.getTime() - dateTimeA.getTime();
    });
  }, [activeMonthData]);

  // Load cached AI analysis when month changes
  useEffect(() => {
    if (!activeMonthKey) return;
    const cached = localStorage.getItem(`emosync_ai_analysis_${activeMonthKey}`);
    if (cached) {
      setAiReport(cached);
      setError('');
    } else {
      setAiReport('');
      setError('');
    }
  }, [activeMonthKey]);

  const handleGetGeminiAnalysis = async () => {
    if (!activeMonthData) return;
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          monthName: activeMonthData.monthName,
          records: filteredRecords,
        }),
      });

      if (!response.ok) {
        let errDesc = 'Server error occurred.';
        try {
          const errData = await response.json();
          errDesc = errData.error || errDesc;
        } catch (e) {}
        throw new Error(errDesc);
      }

      const data = await response.json();
      setAiReport(data.analysis);
      localStorage.setItem(`emosync_ai_analysis_${activeMonthKey}`, data.analysis);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Failed to complete sentiment analysis. Please check your system endpoints.');
    } finally {
      setIsLoading(false);
    }
  };

  // Calculate previous month data to offer side-by-side trends
  const trendComparison = useMemo(() => {
    if (monthlyStats.length < 2 || !activeMonthKey) return null;
    
    const activeIndex = monthlyStats.findIndex(m => m.monthKey === activeMonthKey);
    // Previous is index + 1 in a chronologically reversed sorted list
    const prevMonthData = monthlyStats[activeIndex + 1];
    if (!prevMonthData) return null;

    const currentScore = activeMonthData?.positivityScore || 0;
    const prevScore = prevMonthData.positivityScore;
    const diff = currentScore - prevScore;

    return {
      prevMonthName: prevMonthData.monthName,
      prevScore,
      diff,
      improved: diff >= 0
    };
  }, [monthlyStats, activeMonthKey, activeMonthData]);

  // Custom SVG Gauge Arc Path Builder
  const polarToCartesian = (centerX: number, centerY: number, radius: number, angleInDegrees: number) => {
    const angleInRadians = ((angleInDegrees - 180) * Math.PI) / 180.0;
    return {
      x: centerX + radius * Math.cos(angleInRadians),
      y: centerY + radius * Math.sin(angleInRadians)
    };
  };

  const describeArc = (x: number, y: number, radius: number, startAngle: number, endAngle: number) => {
    const start = polarToCartesian(x, y, radius, endAngle);
    const end = polarToCartesian(x, y, radius, startAngle);
    const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
    return [
      'M', start.x, start.y,
      'A', radius, radius, 0, largeArcFlag, 0, end.x, end.y
    ].join(' ');
  };

  // Render Gauge Needle Coordinate Math
  const getNeedleCoordinates = (percentage: number, cx: number, cy: number, length: number) => {
    // 0% -> 180 deg (Left side)
    // 100% -> 360 deg (Right side)
    const angle = 180 + (percentage / 100) * 180;
    const radians = (angle * Math.PI) / 180;
    return {
      x: cx + length * Math.cos(radians),
      y: cy + length * Math.sin(radians)
    };
  };

  // Get qualitative appraisal
  const getAppraisal = (score: number) => {
    if (score >= 80) {
      return {
        label: 'Vibrant Harmony',
        colorClass: 'text-brand-primary',
        bgClass: 'bg-brand-primary-container text-brand-primary border-brand-primary-light/20',
        desc: 'Team members are highly satisfied, maintaining excellent work-life balance and deep collaborative energy.',
        emoji: '🌿'
      };
    } else if (score >= 60) {
      return {
        label: 'Stable Alignment',
        colorClass: 'text-brand-primary-light',
        bgClass: 'bg-emerald-50 text-emerald-800 border-emerald-100',
        desc: 'Workplace mood is steady and balanced. Pockets of excellence counterbalance standard operational stresses.',
        emoji: '☀️'
      };
    } else if (score >= 40) {
      return {
        label: 'Moderate Fatigue',
        colorClass: 'text-brand-accent',
        bgClass: 'bg-brand-accent-container text-amber-900 border-brand-accent/20',
        desc: 'Subtle warning signals. Staff fatigue or minor delivery pain points are surfacing. Highly recommended to monitor.',
        emoji: '🌿'
      };
    } else {
      return {
        label: 'High Stress Alert',
        colorClass: 'text-brand-error-light',
        bgClass: 'bg-brand-error-container text-brand-error border-brand-error-light/15',
        desc: 'Adverse risk metrics. Burnout or team friction is elevated. Urgent organizational support is advised.',
        emoji: '🚨'
      };
    }
  };

  const appraisal = activeMonthData ? getAppraisal(activeMonthData.positivityScore) : null;

  return (
    <div id="monthly-summary-container" className="space-y-8 animate-fade-in text-left">
      
      {/* Title Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-extrabold text-2.5xl text-brand-secondary-dark tracking-tight">
            Monthly Sentiment Summary
          </h2>
          <p className="text-xs text-brand-secondary mt-1">
            Analyze broader monthly trends, check localized positivity alignment, and study qualitative notes.
          </p>
        </div>

        {/* Month Selector dropdown */}
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-brand-primary/80" />
          <select
            id="month-picker"
            value={activeMonthKey}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-700 focus:outline-none focus:ring-1 focus:ring-brand-primary/50 cursor-pointer shadow-sm"
          >
            {monthlyStats.length === 0 ? (
              <option value="">No data available</option>
            ) : (
              monthlyStats.map((m) => (
                <option key={m.monthKey} value={m.monthKey}>
                  {m.monthName} ({m.total} replies)
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {monthlyStats.length === 0 ? (
        <div className="glass-card rounded-2xl p-16 text-center shadow-md space-y-4">
          <div className="w-16 h-16 bg-brand-primary-container/30 text-brand-primary rounded-full flex items-center justify-center mx-auto">
            <CalendarDays className="w-8 h-8" />
          </div>
          <h3 className="font-display font-extrabold text-lg text-brand-secondary-dark">No Monthly Data Available</h3>
          <p className="text-xs text-brand-secondary max-w-sm mx-auto">
            Your database is currently empty. Head over to the Employee Mini-App to log some emoji votes!
          </p>
        </div>
      ) : (
        <>
          {/* Main Content Layout Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left 5 cols: Custom SVG Dial Gauge Card */}
            <div className="lg:col-span-5 glass-card rounded-3xl p-6 shadow-md border border-white/60 space-y-6 flex flex-col items-center">
              <div className="w-full text-center pb-2 border-b border-gray-100 flex items-center justify-between">
                <span className="text-xs font-bold text-brand-secondary uppercase tracking-widest">
                  Positivity Gauge
                </span>
                <span className="text-[10px] bg-brand-primary-container/60 text-brand-primary font-bold px-2 py-0.5 rounded-full">
                  {activeMonthData?.monthName}
                </span>
              </div>

              {/* Dynamic SVG Gauge */}
              {activeMonthData && (
                <div id="gauge-display-block" className="relative w-full max-w-[280px] h-[190px] flex flex-col items-center justify-center mt-4">
                  <svg 
                    width="100%" 
                    height="100%" 
                    viewBox="0 0 300 200" 
                    className="overflow-visible"
                  >
                    {/* Definitions for Gradients */}
                    <defs>
                      <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#E29578" /> {/* Peach/Coral */}
                        <stop offset="50%" stopColor="#E8EAE6" /> {/* Muted Sage/Sand */}
                        <stop offset="100%" stopColor="#5A6355" /> {/* Forest Green */}
                      </linearGradient>
                    </defs>

                    {/* Background Arc Track */}
                    <path
                      d={describeArc(150, 160, 110, 0, 180)}
                      fill="none"
                      stroke="#E8EAE6"
                      strokeWidth="18"
                      strokeLinecap="round"
                    />

                    {/* Coloured Active Gradient Arc */}
                    {activeMonthData.positivityScore > 0 && (
                      <path
                        d={describeArc(
                          150, 
                          160, 
                          110, 
                          0, 
                          (activeMonthData.positivityScore / 100) * 180
                        )}
                        fill="none"
                        stroke="url(#gaugeGradient)"
                        strokeWidth="18"
                        strokeLinecap="round"
                        className="transition-all duration-1000 ease-out"
                      />
                    )}

                    {/* Numeric and Metric Ticks */}
                    {[0, 25, 50, 75, 100].map(val => {
                      const pos = polarToCartesian(150, 160, 126, (val / 100) * 180);
                      return (
                        <g key={val}>
                          <text
                            x={pos.x}
                            y={pos.y}
                            fill="#8A9286"
                            fontSize="10"
                            fontWeight="bold"
                            textAnchor="middle"
                            fontFamily="monospace"
                          >
                            {val}%
                          </text>
                        </g>
                      );
                    })}

                    {/* Center Core Hub */}
                    <circle cx="150" cy="160" r="14" fill="#2D332B" />
                    <circle cx="150" cy="160" r="6" fill="#fdfcf9" />

                    {/* Needle Pointer */}
                    {(() => {
                      const needleTip = getNeedleCoordinates(
                        activeMonthData.positivityScore, 
                        150, 
                        160, 
                        90
                      );
                      return (
                        <line
                          x1="150"
                          y1="160"
                          x2={needleTip.x}
                          y2={needleTip.y}
                          stroke="#2D332B"
                          strokeWidth="4"
                          strokeLinecap="round"
                          className="transition-all duration-1000 ease-out"
                        />
                      );
                    })()}
                  </svg>

                  {/* Absolute positioning of score inside the dial */}
                  <div className="absolute bottom-2 text-center">
                    <div className="font-display font-black text-4xl text-brand-secondary-dark tracking-tight">
                      {activeMonthData.positivityScore}%
                    </div>
                    <p className="text-[10px] text-brand-secondary/80 font-bold uppercase tracking-wider font-sans mt-0.5">
                      Positivity Score
                    </p>
                  </div>
                </div>
              )}

              {/* Qualitative Status Summary */}
              {appraisal && (
                <div className={`w-full p-4 rounded-2xl border ${appraisal.bgClass} text-center space-y-1.5`}>
                  <div className="text-sm font-bold flex items-center justify-center gap-1.5">
                    <span className="text-base">{appraisal.emoji}</span>
                    <span>{appraisal.label}</span>
                  </div>
                  <p className="text-[11px] leading-relaxed opacity-95">
                    {appraisal.desc}
                  </p>
                </div>
              )}

              {/* Trend Tracker Box */}
              {trendComparison && (
                <div className="w-full text-xs flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl">
                  <span className="text-gray-500 font-medium">Compared to {trendComparison.prevMonthName}:</span>
                  <div className="flex items-center gap-1 font-bold">
                    {trendComparison.improved ? (
                      <span className="text-brand-primary flex items-center gap-0.5 bg-emerald-50 py-0.5 px-2 rounded-full border border-emerald-100 text-[11px]">
                        <TrendingUp className="w-3.5 h-3.5" /> +{trendComparison.diff}%
                      </span>
                    ) : (
                      <span className="text-[#E29578] flex items-center gap-0.5 bg-[#F5E6E1] py-0.5 px-2 rounded-full border border-orange-100 text-[11px]">
                        <TrendingDown className="w-3.5 h-3.5" /> {trendComparison.diff}%
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right 7 cols: Statistics Details and Feed Database */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Bento Grid: Monthly Distribution Counts */}
              {activeMonthData && (
                <div className="grid grid-cols-3 gap-4">
                  {/* Happy Box */}
                  <div className="bg-emerald-50/40 border border-emerald-100/60 p-4 rounded-2xl text-center space-y-1">
                    <div className="text-2xl">😊</div>
                    <div className="text-xl font-bold font-display text-brand-primary">
                      {activeMonthData.happy}
                    </div>
                    <p className="text-[10px] text-brand-secondary font-medium uppercase tracking-wider">
                      Happy Votes
                    </p>
                  </div>

                  {/* Normal Box */}
                  <div className="bg-amber-50/20 border border-amber-100/40 p-4 rounded-2xl text-center space-y-1">
                    <div className="text-2xl">😐</div>
                    <div className="text-xl font-bold font-display text-amber-800">
                      {activeMonthData.normal}
                    </div>
                    <p className="text-[10px] text-brand-secondary font-medium uppercase tracking-wider">
                      Normal Votes
                    </p>
                  </div>

                  {/* Unhappy Box */}
                  <div className="bg-rose-50/40 border border-rose-100/40 p-4 rounded-2xl text-center space-y-1">
                    <div className="text-2xl">😔</div>
                    <div className="text-xl font-bold font-display text-[#E29578]">
                      {activeMonthData.unhappy}
                    </div>
                    <p className="text-[10px] text-brand-secondary font-medium uppercase tracking-wider">
                      Unhappy Votes
                    </p>
                  </div>
                </div>
              )}

              {/* Monthly Actionable Advice Block */}
              {activeMonthData && (
                <div className="bg-brand-primary-container/20 border border-brand-primary-container/30 rounded-2xl p-5 space-y-2.5">
                  <div className="flex items-center gap-2 font-bold text-xs text-brand-secondary-dark uppercase tracking-wider">
                    <Award className="w-4 h-4 text-brand-primary" />
                    Recommended Wellness Action plan
                  </div>
                  <p className="text-xs text-brand-secondary leading-normal">
                    {activeMonthData.positivityScore >= 80 ? (
                      'Workplace alignment is operating at a peak performance loop. Take advantage of this high team momentum to champion bold goals, schedule knowledge sharing labs, or secure space for creative cross-functional hackathons. Be sure to formally recognize stand-out contributors!'
                    ) : activeMonthData.positivityScore >= 60 ? (
                      'Your teams are enjoying relative peace, but some workloads may feel static. Focus on organizing lighter micro-breaks, and try initiating low-friction, casual feedback check-ins. Keep an open channel for team-level process improvement suggestions.'
                    ) : (
                      'Elevated stresses or misalignments are impacting general morale. Consider hosting a quiet retrospective or alignment sync to discover root pain points, reduce high delivery pressure/overtime cycles, and offer dedicated structural spacing for decompression.'
                    )}
                  </p>
                </div>
              )}

              {/* Feed: Monthly Employee Voice Log */}
              <div className="glass-card rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                  <h4 className="font-display font-bold text-sm text-brand-secondary-dark flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-brand-primary" /> 
                    Employee Feedback ({filteredRecords.length})
                  </h4>
                  <span className="text-[10px] text-brand-secondary font-mono">
                    All logs for this month
                  </span>
                </div>

                {filteredRecords.length === 0 ? (
                  <div className="py-12 text-center text-xs text-brand-secondary">
                    No individual submissions recorded for this month.
                  </div>
                ) : (
                  <div className="space-y-3.5 max-h-[360px] overflow-y-auto pr-1">
                    {filteredRecords.map(rec => (
                      <div 
                        key={rec.id} 
                        className="p-3 bg-brand-bg/50 border border-gray-100 rounded-xl hover:bg-slate-50 transition-all flex items-start gap-4"
                      >
                        {/* Sentiment Emoji marker */}
                        <div className={`w-9 h-9 shrink-0 text-lg rounded-full flex items-center justify-center border ${
                          rec.mood === 'happy' ? 'bg-brand-primary-container/30 border-brand-primary-light/10 text-brand-primary' :
                          rec.mood === 'normal' ? 'bg-amber-50 border-amber-100 text-amber-800' :
                          'bg-brand-error-container/30 border-brand-error-light/10 text-brand-error'
                        }`}>
                          {rec.emoji}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h5 className="text-xs font-bold text-brand-secondary-dark truncate">
                              {rec.employeeName}
                            </h5>
                            <span className="text-[10px] text-gray-400 font-mono shrink-0">
                              {rec.date} {rec.time}
                            </span>
                          </div>

                          <div className="mt-1 flex flex-col sm:flex-row sm:items-center gap-1.5">
                            <span className={`inline-block w-fit px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                              rec.mood === 'happy' ? 'bg-brand-primary-container text-brand-primary' :
                              rec.mood === 'normal' ? 'bg-brand-accent-container text-amber-800' :
                              'bg-brand-[#FCEEEA] text-[#E29578]'
                            }`}>
                              {rec.mood}
                            </span>
                            {rec.note ? (
                              <p className="text-[11px] text-brand-secondary italic truncate max-w-sm">
                                "{rec.note}"
                              </p>
                            ) : (
                              <span className="text-[9px] text-gray-300 italic">No notes written</span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>

          </div>

          {/* EmoSync Gemini AI Analyst Card */}
          <div id="emosync-gemini-ai-analysis-panel" className="mt-8 glass-card rounded-3xl p-8 border border-white/60 relative overflow-hidden shadow-xl animate-fade-in text-left">
            <div className="absolute top-0 right-0 w-48 h-48 bg-brand-primary/5 rounded-full filter blur-2xl pointer-events-none" />
            <div className="absolute -bottom-8 -left-8 w-48 h-48 bg-brand-accent/5 rounded-full filter blur-2xl pointer-events-none" />

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-brand-primary-container text-brand-primary flex items-center justify-center shadow-sm shrink-0">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-display font-black text-base md:text-lg text-brand-secondary-dark tracking-tight flex items-center gap-1.5 leading-none">
                    Gemini AI Sentiment Consultant
                  </h3>
                  <p className="text-xs text-brand-secondary mt-1">
                    Harness advanced Large Language Models to contextualize team sentiment and unlock HR wellness strategies.
                  </p>
                </div>
              </div>

              {activeMonthData && activeMonthData.total > 0 && (
                <button
                  type="button"
                  id="generate-ai-analysis-btn"
                  onClick={handleGetGeminiAnalysis}
                  disabled={isLoading}
                  className="px-5 py-2.5 bg-brand-secondary-dark text-white rounded-xl font-display font-bold text-xs tracking-wider uppercase hover:bg-brand-primary transition-all flex items-center justify-center gap-2 shadow-md active:translate-y-px disabled:bg-gray-100 disabled:text-gray-400 disabled:shadow-none disabled:cursor-not-allowed group shrink-0"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Analyzing...
                    </>
                  ) : aiReport ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 group-hover:rotate-180 transition-transform duration-500" />
                      Regenerate Report
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-brand-primary-light animate-pulse" />
                      Generate AI Report
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Content Area */}
            <div className="mt-6">
              {isLoading ? (
                /* Dynamic loading feedback */
                <div className="space-y-4 py-8 text-center animate-pulse">
                  <div className="inline-flex items-center gap-2 bg-brand-primary-container/40 text-brand-primary font-bold text-xs px-3.5 py-1.5 rounded-full">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Gemini is synthesizing feedback logs...</span>
                  </div>
                  <div className="max-w-md mx-auto space-y-2 mt-4">
                    <div className="h-3 bg-gray-200/80 rounded" />
                    <div className="h-3 bg-gray-200/80 rounded w-[85%] mx-auto" />
                    <div className="h-3 bg-gray-200/80 rounded w-[60%] mx-auto" />
                  </div>
                </div>
              ) : error ? (
                /* Error presentation */
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-100 text-rose-950 flex gap-3 items-start">
                  <AlertCircle className="w-5 h-5 text-brand-error shrink-0 mt-0.5" />
                  <div className="text-xs space-y-2">
                    <p className="font-bold text-sm">Could not complete analysis</p>
                    <p className="text-rose-800/90 leading-relaxed block">
                      {error}
                    </p>
                    <p className="text-rose-700/80 leading-relaxed text-[10px] italic">
                      Ensure your <code className="font-mono bg-white px-1 py-0.5 rounded border border-rose-100 font-bold">GEMINI_API_KEY</code> is configured correctly in the Secrets panel of EmoSync.
                    </p>
                  </div>
                </div>
              ) : aiReport ? (
                /* High-fidelity parsed Markdown report output */
                <div id="ai-report-output-container" className="bg-white/40 border border-gray-100 p-6 md:p-8 rounded-2xl max-h-[550px] overflow-y-auto shadow-inner">
                  <ReactMarkdown
                    components={{
                      h1: ({children}) => <h1 className="font-display font-black text-lg text-brand-secondary-dark mt-6 mb-3 pb-2 border-b border-gray-100 first:mt-0">{children}</h1>,
                      h2: ({children}) => <h2 className="font-display font-extrabold text-sm text-brand-secondary-dark mt-5 mb-2">{children}</h2>,
                      h3: ({children}) => <h3 className="font-display font-bold text-xs text-brand-secondary-dark mt-4 mb-1.5">{children}</h3>,
                      p: ({children}) => <p className="text-xs text-brand-secondary leading-relaxed mb-3.5">{children}</p>,
                      ul: ({children}) => <ul className="list-disc pl-5 space-y-1.5 mb-4 text-xs text-brand-secondary">{children}</ul>,
                      ol: ({children}) => <ol className="list-decimal pl-5 space-y-1.5 mb-4 text-xs text-brand-secondary">{children}</ol>,
                      li: ({children}) => <li className="pl-0.5 text-xs text-brand-secondary">{children}</li>,
                      blockquote: ({children}) => <blockquote className="border-l-4 border-brand-primary bg-brand-primary-container/20 p-3 rounded-r-xl italic my-4 text-xs text-brand-secondary-dark">{children}</blockquote>,
                      strong: ({children}) => <strong className="font-bold text-brand-secondary-dark">{children}</strong>,
                      hr: () => <hr className="my-5 border-gray-100" />,
                    }}
                  >
                    {aiReport}
                  </ReactMarkdown>
                </div>
              ) : (
                /* Default welcome / CTA */
                <div className="py-8 text-center max-w-lg mx-auto space-y-4">
                  <div className="w-14 h-14 bg-brand-primary-container/40 text-brand-primary rounded-full flex items-center justify-center mx-auto animate-pulse">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <h4 className="font-display font-bold text-brand-secondary-dark text-sm">
                    Activate Monthly Sentiment Consulting
                  </h4>
                  <p className="text-xs text-brand-secondary leading-relaxed">
                    Combine this month's numerical safety distributions with employee commentary. Gemini will securely summarize anonymous operational tension triggers and construct high-impact organizational buffers.
                  </p>
                  {(!activeMonthData || activeMonthData.total === 0) ? (
                    <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs text-brand-secondary">
                      No logs collected for this month yet. Check back once members report.
                    </div>
                  ) : (
                    <button
                      type="button"
                      id="generate-ai-analysis-btn-cta"
                      onClick={handleGetGeminiAnalysis}
                      className="inline-flex items-center gap-2 px-5 py-3 bg-brand-primary hover:bg-brand-primary/95 text-white text-xs font-bold rounded-xl shadow-md transition-all active:translate-y-px uppercase tracking-wider font-display shrink-0"
                    >
                      <Sparkles className="w-4 h-4 text-brand-primary-light" /> Synthesize AI Analysis
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}

    </div>
  );
}
