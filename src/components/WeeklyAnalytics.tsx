import React, { useState, useMemo } from 'react';
import { 
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend, LineChart, Line, XAxis, YAxis, CartesianGrid 
} from 'recharts';
import { 
  ChevronLeft, ChevronRight, Calendar, Info, Smile, Meh, Frown, Sparkles, AlertCircle, Quote
} from 'lucide-react';
import { MoodRecord, MoodType } from '../types';

interface WeeklyAnalyticsProps {
  records: MoodRecord[];
}

interface WeekOption {
  mondayStr: string; // YYYY-MM-DD
  sundayStr: string; // YYYY-MM-DD
  label: string; // Week of MMM DD - MMM DD, YYYY
}

export default function WeeklyAnalytics({ records }: WeeklyAnalyticsProps) {
  // Helper to find Monday of any date
  const getMondayDateOfStr = (dateStr: string) => {
    const d = new Date(dateStr);
    const day = d.getDay();
    // Monday of this week: adjust when day is Sunday
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d);
    monday.setDate(diff);
    monday.setHours(0,0,0,0);
    return monday;
  };

  const formatDateLabel = (d: Date) => {
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // Generate list of unique weeks present in the records, plus current week if not present
  const availableWeeks = useMemo(() => {
    const weeksMap: Record<string, WeekOption> = {};

    // Base week of today
    const todayMonday = getMondayDateOfStr(new Date().toISOString().split('T')[0]);
    const todaySunday = new Date(todayMonday);
    todaySunday.setDate(todayMonday.getDate() + 6);
    
    const todayMondayStr = todayMonday.toISOString().split('T')[0];
    const todaySundayStr = todaySunday.toISOString().split('T')[0];
    
    weeksMap[todayMondayStr] = {
      mondayStr: todayMondayStr,
      sundayStr: todaySundayStr,
      label: `Week of ${formatDateLabel(todayMonday)} - ${formatDateLabel(todaySunday)}`
    };

    // Scan record dates
    records.forEach(r => {
      try {
        const mon = getMondayDateOfStr(r.date);
        const sun = new Date(mon);
        sun.setDate(mon.getDate() + 6);
        const monStr = mon.toISOString().split('T')[0];
        const sunStr = sun.toISOString().split('T')[0];

        if (!weeksMap[monStr]) {
          weeksMap[monStr] = {
            mondayStr: monStr,
            sundayStr: sunStr,
            label: `Week of ${formatDateLabel(mon)} - ${formatDateLabel(sun)}`
          };
        }
      } catch (e) {
        // ignore malformed dates
      }
    });

    // Sort weeks descending (newest first)
    return Object.values(weeksMap).sort((a, b) => b.mondayStr.localeCompare(a.mondayStr));
  }, [records]);

  // Selected week Monday string
  const [selectedWeekMon, setSelectedWeekMon] = useState<string>(
    availableWeeks[0]?.mondayStr || new Date().toISOString().split('T')[0]
  );

  // Find index of current week in options
  const selectedIndex = availableWeeks.findIndex(w => w.mondayStr === selectedWeekMon);
  const currentWeek = availableWeeks[selectedIndex] || availableWeeks[0];

  // Navigate previous & next
  const handlePrevWeek = () => {
    if (selectedIndex < availableWeeks.length - 1) {
      setSelectedWeekMon(availableWeeks[selectedIndex + 1].mondayStr);
    }
  };

  const handleNextWeek = () => {
    if (selectedIndex > 0) {
      setSelectedWeekMon(availableWeeks[selectedIndex - 1].mondayStr);
    }
  };

  // Filter records for the selected week
  const weeklyRecords = useMemo(() => {
    if (!currentWeek) return [];
    const mon = new Date(currentWeek.mondayStr);
    mon.setHours(0,0,0,0);
    const sun = new Date(currentWeek.sundayStr);
    sun.setHours(23,59,59,999);

    return records.filter(r => {
      const rDate = new Date(r.date);
      return rDate >= mon && rDate <= sun;
    });
  }, [currentWeek, records]);

  // WEEKLY MOOD DISTRIBUTION DATA
  const distribution = useMemo(() => {
    const total = weeklyRecords.length || 1;
    const happy = weeklyRecords.filter(r => r.mood === 'happy').length;
    const normal = weeklyRecords.filter(r => r.mood === 'normal').length;
    const unhappy = weeklyRecords.filter(r => r.mood === 'unhappy').length;

    return {
      total: weeklyRecords.length,
      happy,
      normal,
      unhappy,
      happyPct: Math.round((happy / total) * 100),
      normalPct: Math.round((normal / total) * 100),
      unhappyPct: Math.round((unhappy / total) * 100),
      positivityScore: Math.round(((happy + normal * 0.5) / total) * 100)
    };
  }, [weeklyRecords]);

  // Recharts Pie Source Data
  const pieData = useMemo(() => {
    return [
      { name: 'Happy 😊', value: distribution.happy, color: '#5A6355' },
      { name: 'Normal 😐', value: distribution.normal, color: '#D8E2DC' },
      { name: 'Unhappy 😔', value: distribution.unhappy, color: '#E29578' }
    ].filter(item => item.value > 0); // only show existing values to look clean
  }, [distribution]);

  // WEEK DAY ANALYSIS FROM MONDAY - SUNDAY
  const dailyData = useMemo(() => {
    const daysName = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const daysOffset = [1, 2, 3, 4, 5, 6, 0]; // Monday is index 1, Sunday is 0 inside getDay()

    if (!currentWeek) return [];

    const weekMonDate = new Date(currentWeek.mondayStr);

    return daysName.map((dayName, idx) => {
      const currentDayDate = new Date(weekMonDate);
      currentDayDate.setDate(weekMonDate.getDate() + idx);
      const dayDateStr = currentDayDate.toISOString().split('T')[0];

      // Filter submissions on this specific day
      const dayRecords = weeklyRecords.filter(r => r.date === dayDateStr);

      const happyCount = dayRecords.filter(r => r.mood === 'happy').length;
      const normalCount = dayRecords.filter(r => r.mood === 'normal').length;
      const unhappyCount = dayRecords.filter(r => r.mood === 'unhappy').length;
      const total = dayRecords.length;

      // Score: Happy = 3.0, Normal = 2.0, Unhappy = 1.0
      // We project a nicer workplace sentiment average from 1.0 (Low) to 3.0 (Excellent)
      const avgScore = total > 0 
        ? parseFloat(((happyCount * 3 + normalCount * 2 + unhappyCount * 1) / total).toFixed(2))
        : 2.0; // default to neutral if no data for smooth rendering

      const positivity = total > 0
        ? Math.round(((happyCount + normalCount * 0.5) / total) * 100)
        : null;

      return {
        key: dayName.substring(0, 3), // e.g. Mon, Tue
        fullName: dayName,
        date: dayDateStr,
        count: total,
        happy: happyCount,
        normal: normalCount,
        unhappy: unhappyCount,
        avgScore, // Average value for the trend line
        positivity
      };
    });
  }, [currentWeek, weeklyRecords]);

  // CALCULATE SUMMARY STATISTICS FOR WEEK
  const statistics = useMemo(() => {
    if (weeklyRecords.length === 0) {
      return {
        happiestDay: 'No Data',
        lowestDay: 'No Data',
        mostVotedMood: 'No Data',
        positivityPct: 0
      };
    }

    // Filter out days which actually have votes
    const activeDays = dailyData.filter(d => d.count > 0);
    
    let happiestDayName = 'No Data';
    let lowestDayName = 'No Data';

    if (activeDays.length > 0) {
      // Sort active days by their average scores
      const sortedHappy = [...activeDays].sort((a, b) => b.avgScore - a.avgScore);
      const sortedLowest = [...activeDays].sort((a, b) => a.avgScore - b.avgScore);

      happiestDayName = sortedHappy[0].fullName;
      lowestDayName = sortedLowest[0].fullName;
    }

    // Most voted mood
    const { happy, normal, unhappy } = distribution;
    const max = Math.max(happy, normal, unhappy);
    let mostVoted = 'Normal 😐';
    if (max === happy) mostVoted = 'Happy 😊';
    else if (max === unhappy) mostVoted = 'Unhappy 😔';

    return {
      happiestDay: happiestDayName,
      lowestDay: lowestDayName,
      mostVotedMood: mostVoted,
      positivityPct: distribution.positivityScore
    };
  }, [weeklyRecords, dailyData, distribution]);

  // GENERATE AUTOMATED RULE-BASED INSIGHT DETAILS
  const insights = useMemo(() => {
    const list: { type: 'success' | 'warn' | 'info'; title: string; desc: string }[] = [];

    if (weeklyRecords.length === 0) {
      return [{
        type: 'info' as const,
        title: 'Gathering Analytics',
        desc: 'Submit daily employee votes to unlock automated, rule-based culture diagnostics.'
      }];
    }

    // Rule A: Over positivity index
    if (distribution.positivityScore >= 70) {
      list.push({
        type: 'success',
        title: 'Overall positive week',
        desc: `High positivity quotient of ${distribution.positivityScore}% indicates stable team momentum. Great job facilitating consistent feedback cycles!`
      });
    } else if (distribution.positivityScore < 50) {
      list.push({
        type: 'warn',
        title: 'Weekly Sentiment Dip Detected',
        desc: `Positivity score fell below 50% (${distribution.positivityScore}%). Consider decreasing meeting load or scheduling quick individual check-ins.`
      });
    } else {
      list.push({
        type: 'info',
        title: 'Balanced Weekly Sentiments',
        desc: `The team is displaying a balanced focus and standard mood cycle of ${distribution.positivityScore}%.`
      });
    }

    // Find if Friday is happiest
    const fri = dailyData.find(d => d.fullName === 'Friday');
    const mon = dailyData.find(d => d.fullName === 'Monday');
    const wed = dailyData.find(d => d.fullName === 'Wednesday');
    const thu = dailyData.find(d => d.fullName === 'Thursday');

    // Rule B: "Friday was the happiest day"
    if (fri && fri.count > 0) {
      const otherDaysWithVotes = dailyData.filter(d => d.fullName !== 'Friday' && d.count > 0);
      const isFriHappiest = otherDaysWithVotes.every(d => fri.avgScore >= d.avgScore);
      if (isFriHappiest && fri.happy > 0) {
        list.push({
          type: 'success',
          title: 'Friday was the happiest day',
          desc: `Perfect weekend kickoff! Friday registered a peak emotional score of ${fri.avgScore}, demonstrating standard "Friday Feeling" boosts.`
        });
      }
    }

    // Rule C: "Midweek mood dropped"
    if (wed && thu && mon && fri) {
      const midweekAvg = (wed.count > 0 ? wed.avgScore : 2) + (thu.count > 0 ? thu.avgScore : 2);
      const sideAvg = (mon.count > 0 ? mon.avgScore : 2) + (fri.count > 0 ? fri.avgScore : 2);
      
      if (midweekAvg < sideAvg && (wed.count > 0 || thu.count > 0)) {
        list.push({
          type: 'warn',
          title: 'Midweek mood dropped',
          desc: `Consistent with corporate midweek fatigue blocks, Wednesday and Thursday registrations display lower sentiment scores. Try holding Wednesday "no-meeting focus day" blocks.`
        });
      }
    }

    // Rule D: Burnout flag
    if (distribution.unhappy >= 3) {
      list.push({
        type: 'warn',
        title: 'Stress Warning Action Item',
        desc: `Multiple employees (${distribution.unhappy} submissions) flagged unhappy mood states this week. We highly recommend HR or Team Leads review current sprint allocations.`
      });
    }

    return list;
  }, [weeklyRecords, dailyData, distribution]);

  // Fallback if no records in selected week
  const hasData = weeklyRecords.length > 0;

  return (
    <div className="space-y-8 animate-fade-in text-left">
      
      {/* WEEK CONTROLS / DROPDOWN NAVIGATOR */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 glass-card rounded-2xl soft-shadow">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-primary-container/35 text-brand-primary flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-brand-secondary tracking-widest font-sans">
              Emotional Period Selection
            </span>
            <h2 className="font-display font-extrabold text-lg text-brand-secondary-dark mt-0.5">
              Weekly Trends Analysis
            </h2>
          </div>
        </div>

        {/* Previous / Dropdown / Next navigation items */}
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            onClick={handlePrevWeek}
            disabled={selectedIndex === availableWeeks.length - 1}
            className={`p-2 rounded-xl border border-gray-200 transition-colors ${
              selectedIndex === availableWeeks.length - 1
                ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
            title="Previous Week"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <select
            id="analytics-week-selector"
            value={selectedWeekMon}
            onChange={(e) => setSelectedWeekMon(e.target.value)}
            className="flex-1 sm:flex-none px-4 py-2 text-xs font-semibold rounded-xl border border-gray-200 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 cursor-pointer"
          >
            {availableWeeks.map((week) => (
              <option key={week.mondayStr} value={week.mondayStr}>
                {week.label}
              </option>
            ))}
          </select>

          <button
            onClick={handleNextWeek}
            disabled={selectedIndex === 0}
            className={`p-2 rounded-xl border border-gray-200 transition-colors ${
              selectedIndex === 0
                ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
            title="Next Week"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* DETAILED SUMMARY STATISTICS CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 border border-gray-150 soft-shadow">
          <p className="text-[10px] uppercase font-bold text-brand-secondary tracking-wider">Happiest Day of Week</p>
          <p className="font-display font-black text-base text-brand-secondary-dark mt-1 flex items-center gap-1">
            🌸 <span className="truncate">{statistics.happiestDay}</span>
          </p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-150 soft-shadow">
          <p className="text-[10px] uppercase font-bold text-brand-secondary tracking-wider">Lowest Mood Day</p>
          <p className="font-display font-black text-base text-amber-900 mt-1 flex items-center gap-1">
            ⚡ <span className="truncate">{statistics.lowestDay}</span>
          </p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-150 soft-shadow">
          <p className="text-[10px] uppercase font-bold text-brand-secondary tracking-wider">Most Voted Mood</p>
          <p className="font-display font-black text-base text-brand-secondary-dark mt-1">
            {statistics.mostVotedMood}
          </p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-150 soft-shadow">
          <p className="text-[10px] uppercase font-bold text-brand-secondary tracking-wider">Positivity Percentage</p>
          <p className={`font-display font-black text-base mt-1 ${statistics.positivityPct >= 60 ? 'text-brand-primary' : 'text-brand-error'}`}>
            {statistics.positivityPct}%
          </p>
        </div>
      </div>

      {/* GRAPHIC CHASSIS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* CHART A: MOOD DISTRIBUTION (PIE/DOUGHNUT) */}
        <div className="glass-card rounded-2xl p-6 soft-shadow flex flex-col justify-between">
          <div>
            <h3 className="font-display font-extrabold text-base text-brand-secondary-dark flex items-center gap-1.5 mb-1.5">
              <span>●</span> A. Weekly Mood Distribution
            </h3>
            <p className="text-[11px] text-brand-secondary">
              Donut density representing the volume and percentage breakdown of each emotional state.
            </p>
          </div>

          <div className="py-6 flex items-center justify-center min-h-[220px]">
            {!hasData ? (
              <div className="text-center py-12 text-xs text-brand-secondary flex flex-col items-center justify-center">
                <Smile className="w-10 h-10 text-gray-300 mb-2" />
                <p>No mood logs found for this week period.</p>
                <p className="text-[10px] mt-0.5">Please vote using the Mini-app to view charts.</p>
              </div>
            ) : (
              <div className="w-full h-56 flex items-center justify-center">
                <ResponsiveContainer width="99%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={75}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value, name) => [`${value} votes`, name]} 
                      contentStyle={{ background: '#2D332B', color: '#fdfcf9', borderRadius: '8px', fontSize: '11px', border: 'none' }}
                    />
                    <Legend 
                      verticalAlign="bottom" 
                      height={36} 
                      iconSize={8}
                      iconType="circle"
                      wrapperStyle={{ fontSize: '11px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="p-4 bg-[#E8EAE6]/50 rounded-xl space-y-1.5 text-xs text-brand-secondary">
            {hasData ? (
              <>
                <div className="flex justify-between">
                  <span>😊 Happy Moods count</span>
                  <span className="font-bold text-brand-secondary-dark">{distribution.happy} votes ({distribution.happyPct}%)</span>
                </div>
                <div className="flex justify-between">
                  <span>😐 Normal Moods count</span>
                  <span className="font-bold text-brand-secondary-dark">{distribution.normal} votes ({distribution.normalPct}%)</span>
                </div>
                <div className="flex justify-between">
                  <span>😔 Unhappy Moods count</span>
                  <span className="font-bold text-brand-secondary-dark">{distribution.unhappy} votes ({distribution.unhappyPct}%)</span>
                </div>
              </>
            ) : (
              <p className="text-center text-[11px] text-gray-400">Roster data empty for calculation periods.</p>
            )}
          </div>
        </div>

        {/* CHART B: DAILY MOOD TREND (LINE) */}
        <div className="glass-card rounded-2xl p-6 soft-shadow flex flex-col justify-between">
          <div>
            <h3 className="font-display font-extrabold text-base text-brand-secondary-dark flex items-center gap-1.5 mb-1.5">
              <span>●</span> B. Daily Mood Trend (Mon - Sun)
            </h3>
            <p className="text-[11px] text-brand-secondary">
              A line chart showing sentiment changes. Peak values represent highly positive group states.
            </p>
          </div>

          <div className="py-6 flex items-center justify-center min-h-[220px]">
            {!hasData ? (
              <div className="text-center py-12 text-xs text-brand-secondary flex flex-col items-center justify-center">
                <Smile className="w-10 h-10 text-gray-300 mb-2" />
                <p>No trend line logs found for this week period.</p>
                <p className="text-[10px] mt-0.5">Seed some mock data in localStorage to preview.</p>
              </div>
            ) : (
              <div className="w-full h-56">
                <ResponsiveContainer width="99%" height="100%">
                  <LineChart data={dailyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E8EAE6" />
                    <XAxis 
                      dataKey="key" 
                      tick={{ fontSize: 10, fill: '#8A9286' }} 
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      domain={[1, 3]} 
                      ticks={[1, 2, 3]} 
                      tickFormatter={(v) => v === 3 ? '😊' : v === 2 ? '😐' : '😔'} 
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 14 }}
                    />
                    <Tooltip 
                      formatter={(v) => {
                        const score = v as number;
                        if (score >= 2.5) return ['😊 Positive', 'Average Feeling'];
                        if (score >= 1.7) return ['😐 Balanced', 'Average Feeling'];
                        return ['😔 Uncomfortable', 'Average Feeling'];
                      }}
                      labelFormatter={(label) => `Day: ${label}`}
                      contentStyle={{ background: '#2D332B', color: '#fdfcf9', borderRadius: '8px', fontSize: '11px', border: 'none' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="avgScore" 
                      stroke="#5A6355" 
                      strokeWidth={3} 
                      dot={{ r: 4, strokeWidth: 1, fill: '#ffffff' }} 
                      activeDot={{ r: 6 }} 
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="p-3.5 bg-brand-primary-container/35 rounded-xl flex gap-2 text-xs text-emerald-950">
            <Info className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
            <p className="text-[11px] leading-normal font-sans">
              <span className="font-bold">Metric calculation details:</span> EmoSync index computes daily score: happy = 3.0 points, normal = 2.0 points, unhappy = 1.0 points. Daily flat average reflects cohesive workplace trends.
            </p>
          </div>
        </div>

      </div>

      {/* INSIGHTS SECTION (RULE-BASED) */}
      <div className="glass-card rounded-2xl p-6 soft-shadow mt-6">
        <h3 className="font-display font-extrabold text-base text-brand-secondary-dark flex items-center gap-1.5 mb-1">
          <Sparkles className="w-4 h-4 text-brand-primary" /> C. Automated Insights & Recommendations
        </h3>
        <p className="text-[11px] text-brand-secondary mb-4">
          Diagnostic systems scan records to identify stress spots, positive peaks, and organizational feedback items.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {insights.map((ins, i) => (
            <div 
              key={i} 
              className={`p-4 rounded-xl border flex gap-3 ${
                ins.type === 'success' 
                  ? 'bg-brand-primary-container/30 border-brand-primary-light/20 text-emerald-950' 
                  : ins.type === 'warn' 
                  ? 'bg-brand-error-container/20 border-brand-error-light/15 text-rose-950' 
                  : 'bg-indigo-50/40 border-indigo-100 text-brand-secondary-dark'
              }`}
            >
              <div className="shrink-0 mt-0.5">
                {ins.type === 'success' ? (
                  <span className="text-xl">🌸</span>
                ) : ins.type === 'warn' ? (
                  <AlertCircle className="w-5 h-5 text-brand-error-light" />
                ) : (
                  <Info className="w-5 h-5 text-indigo-500" />
                )}
              </div>
              <div className="text-xs">
                <p className="font-bold text-sm tracking-tight">{ins.title}</p>
                <p className="text-brand-secondary mt-1 leading-normal">{ins.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Dynamic HR Recommendation quote */}
        {hasData && (
          <div className="mt-5 p-4 bg-slate-50 border border-dashed border-slate-200 rounded-xl flex items-start gap-2.5">
            <Quote className="w-4 text-brand-primary opacity-65 shrink-0 mt-0.5 Rotate-180" />
            <p className="text-[11px] italic text-brand-secondary leading-relaxed">
              "We recommend checking weekly notes to capture the qualitative factors behind employee emotional responses. Often, tight sprint deployment deadlines make Wednesday and Thursday harder. Resolving these boosts general workplace morale by up to 25%."
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
