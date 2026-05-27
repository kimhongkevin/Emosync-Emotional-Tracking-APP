import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, CheckCircle, Clock, Smile, Sparkles, RefreshCw, Send, 
  AlertCircle, User, Lock, LogOut, HelpCircle, Key, Info
} from 'lucide-react';
import { MoodRecord, MoodType } from '../types';
import { DEFAULT_EMPLOYEES, MOOD_EMOJIS } from '../mockData';

interface EmployeeAppProps {
  records: MoodRecord[];
  onSaveRecords: (updated: MoodRecord[]) => void;
  onNavigateToAdmin?: () => void;
}

export default function EmployeeApp({ records, onSaveRecords, onNavigateToAdmin }: EmployeeAppProps) {
  // Authentication states
  const [typedName, setTypedName] = useState('');
  const [typedID, setTypedID] = useState('');
  const [loginError, setLoginError] = useState('');
  const [showDemoAccounts, setShowDemoAccounts] = useState(false);

  // Initialize logged-in employee from localStorage for a seamless persistent demo
  const [loggedInEmp, setLoggedInEmp] = useState<typeof DEFAULT_EMPLOYEES[0] | null>(() => {
    const saved = localStorage.getItem('emosync_active_employee');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  // Voting states
  const [selectedMood, setSelectedMood] = useState<MoodType | null>(null);
  const [explanation, setExplanation] = useState('');
  const [charLimitError, setCharLimitError] = useState('');
  const [hasVotedToday, setHasVotedToday] = useState(false);
  const [existingRecord, setExistingRecord] = useState<MoodRecord | null>(null);
  
  // UI States
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [showOverridingModal, setShowOverridingModal] = useState(false);

  // String normalizer for flexible user-friendly name matching
  // Lowers case, trims outer space, and collapses any interior double/triple whitespaces to single spaces
  const normalizeName = (name: string) => {
    return name.trim().toLowerCase().replace(/\s+/g, ' ');
  };

  const normalizeID = (id: string) => {
    return id.trim().toLowerCase();
  };

  // Check if current employee has voted today
  useEffect(() => {
    if (!loggedInEmp) {
      setHasVotedToday(false);
      setExistingRecord(null);
      return;
    }

    const todayStr = getTodayISOString();
    const existing = records.find(
      r => r.date === todayStr && r.employeeName.toLowerCase() === loggedInEmp.name.toLowerCase()
    );
    
    if (existing) {
      setHasVotedToday(true);
      setExistingRecord(existing);
    } else {
      setHasVotedToday(false);
      setExistingRecord(null);
    }
  }, [loggedInEmp, records]);

  function getTodayISOString() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!typedName.trim()) {
      setLoginError('Please enter your full name.');
      return;
    }
    if (!typedID.trim()) {
      setLoginError('Please enter your Employee ID password.');
      return;
    }

    const normalizedTypedName = normalizeName(typedName);
    const normalizedTypedID = normalizeID(typedID);

    // Search roster database
    const matchedEmployee = DEFAULT_EMPLOYEES.find(emp => {
      return normalizeName(emp.name) === normalizedTypedName && 
             normalizeID(emp.id) === normalizedTypedID;
    });

    if (matchedEmployee) {
      setLoggedInEmp(matchedEmployee);
      localStorage.setItem('emosync_active_employee', JSON.stringify(matchedEmployee));
      setTypedName('');
      setTypedID('');
      setLoginError('');
    } else {
      setLoginError('Invalid Name or Employee ID combination. Please check your details and try again.');
    }
  };

  const handleLogout = () => {
    setLoggedInEmp(null);
    localStorage.removeItem('emosync_active_employee');
    setSelectedMood(null);
    setExplanation('');
  };

  const handleMoodSelect = (mood: MoodType) => {
    setSelectedMood(mood);
  };

  const handleExplanationChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    setExplanation(text);
    if (text.length > 200) {
      setCharLimitError('Optional comment is limited to 200 characters');
    } else {
      setCharLimitError('');
    }
  };

  const executeSubmit = (shouldOverwrite: boolean) => {
    if (!selectedMood || !loggedInEmp) return;
    
    const nameToSubmit = loggedInEmp.name;
    const todayStr = getTodayISOString();
    
    const d = new Date();
    const timeStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

    const newRecord: MoodRecord = {
      id: `${nameToSubmit.replace(/\s+/g, '-').toLowerCase()}-${todayStr}`,
      employeeName: nameToSubmit,
      date: todayStr,
      time: timeStr,
      mood: selectedMood,
      emoji: MOOD_EMOJIS[selectedMood],
      note: explanation.trim()
    };

    let updatedRecords: MoodRecord[];

    if (shouldOverwrite) {
      // Replace the existing one for today for this employee
      updatedRecords = records.filter(
        r => !(r.date === todayStr && r.employeeName.toLowerCase() === nameToSubmit.toLowerCase())
      );
      updatedRecords.push(newRecord);
    } else {
      // Just insert
      updatedRecords = [...records, newRecord];
    }

    onSaveRecords(updatedRecords);
    
    // Reset and show success
    setShowOverridingModal(false);
    setShowConfirmation(true);
    setTimeout(() => {
      setShowConfirmation(false);
      setSelectedMood(null);
      setExplanation('');
    }, 4000);
  };

  const handleSubmitVote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMood || !loggedInEmp) return;
    if (explanation.length > 200) return;

    if (hasVotedToday) {
      setShowOverridingModal(true);
    } else {
      executeSubmit(false);
    }
  };

  return (
    <div id="employee-app-main-root" className="max-w-xl mx-auto px-4 py-8">
      
      {/* 1. LOGIN SCREEN (RENDERED WHEN NOT LOGGED IN) */}
      {!loggedInEmp ? (
        <div id="employee-login-form-card" className="glass-card shadow-2xl rounded-3xl p-8 border border-white/60 relative overflow-hidden soft-shadow animate-fade-in text-left">
          
          {/* Decorative backdrop blobs */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/5 rounded-full filter blur-xl pointer-events-none" />
          <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-brand-accent/5 rounded-full filter blur-xl pointer-events-none" />

          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-primary-container text-brand-primary mb-3">
              <Smile className="w-7 h-7" />
            </div>
            <h1 className="font-display font-extrabold text-3xl tracking-tight text-brand-secondary-dark">
              EmoSync
            </h1>
            <p className="text-brand-secondary text-sm mt-1.5 max-w-sm mx-auto">
              Welcome to the Employee voting board. Please sign in to log your daily sentiment securely.
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-5">
            
            {/* Employee Full Name Input */}
            <div className="space-y-1.5">
              <label htmlFor="employee-name-input" className="text-xs font-bold uppercase tracking-wider text-brand-secondary">
                Full Name
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 pointer-events-none">
                  <User className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  id="employee-name-input"
                  placeholder="e.g. Ly Ratanak"
                  value={typedName}
                  onChange={(e) => {
                    setTypedName(e.target.value);
                    if (loginError) setLoginError('');
                  }}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 bg-white placeholder:text-gray-400 focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 text-sm transition-all"
                />
              </div>
            </div>

            {/* Employee ID Input */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label htmlFor="employee-id-input" className="text-xs font-bold uppercase tracking-wider text-brand-secondary">
                  Employee ID (Password)
                </label>
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 pointer-events-none">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  id="employee-id-input"
                  placeholder="e.g. emp-1"
                  value={typedID}
                  onChange={(e) => {
                    setTypedID(e.target.value);
                    if (loginError) setLoginError('');
                  }}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 bg-white placeholder:text-gray-400 focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 text-sm font-mono transition-all"
                />
              </div>
            </div>

            {/* Login Error box */}
            {loginError && (
              <div className="p-3 rounded-xl bg-[#FCEEEA] border border-[#E29578]/20 text-[#E29578] text-xs font-medium flex items-start gap-1.5 animate-pulse">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p>{loginError}</p>
              </div>
            )}

            {/* Action buttons */}
            <button
              type="submit"
              className="w-full py-3.5 px-6 rounded-xl font-display font-bold text-sm text-white bg-brand-primary hover:bg-brand-primary/95 shadow-md flex items-center justify-center gap-2 transition-all active:translate-y-px hover:shadow-lg"
            >
              <Key className="w-4 h-4" />
              Sign In Employee
            </button>
          </form>

          {/* Collapsible Helper for available demo roster credentials */}
          <div className="mt-8 border-t border-gray-100 pt-5">
            <button
              type="button"
              onClick={() => setShowDemoAccounts(!showDemoAccounts)}
              className="w-full flex items-center justify-between text-xs font-bold text-brand-primary hover:text-brand-primary-light transition-colors py-1.5 px-1 hover:bg-brand-primary-container/30 rounded-lg"
            >
              <span className="flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-brand-primary" />
                💡 Need testing credentials?
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-brand-primary-container text-brand-primary rounded-full">
                {showDemoAccounts ? 'Hide Roster' : 'View Roster'}
              </span>
            </button>

            {showDemoAccounts && (
              <div className="mt-3 bg-[#E8EAE6]/30 border border-[#E8EAE6] rounded-xl p-4 space-y-3 animate-fade-in text-left">
                <p className="text-[11px] text-brand-secondary leading-relaxed">
                  Type any of these employee names (with correct letter spelling, spacing and casing will adjust automatically) alongside their ID as the password.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {DEFAULT_EMPLOYEES.map(emp => (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => {
                        setTypedName(emp.name);
                        setTypedID(emp.id);
                        setLoginError('');
                      }}
                      className="flex items-center gap-2.5 p-2 bg-white hover:bg-[#D8E2DC]/35 border border-gray-100 rounded-xl transition-all text-left group"
                    >
                      <span className="text-lg group-hover:scale-110 transition-transform">{emp.avatar}</span>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-brand-secondary-dark truncate group-hover:text-brand-primary transition-colors">{emp.name}</p>
                        <p className="text-[10px] text-gray-400 font-mono mt-0.5">Password/ID: <span className="font-bold text-brand-secondary">{emp.id}</span></p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

        </div>
      ) : (
        /* 2. VOTING AREA (RENDERED WHEN LOGGED IN) */
        <div className="space-y-6">
          
          {/* Logged in Active User Banner */}
          <div className="transform hover:scale-[1.01] transition-transform duration-200">
            <div className="glass-card shadow-lg rounded-2xl p-5 border-l-4 border-brand-primary text-left relative">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-brand-primary-container/50 border border-brand-primary-light/10 text-2xl flex items-center justify-center">
                    {loggedInEmp.avatar}
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-brand-primary-container text-brand-primary">
                      Active Session Verified
                    </span>
                    <h3 className="font-display font-extrabold text-base mt-0.5 text-brand-secondary-dark">
                      {loggedInEmp.name}
                    </h3>
                    <p className="text-xs text-brand-secondary">
                      {loggedInEmp.role} — <span className="font-medium text-brand-secondary-dark">{loggedInEmp.department}</span>
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-1 px-3.5 py-2 text-xs font-bold text-[#E29578] hover:text-[#E29578]/80 bg-[#FCEEEA]/70 hover:bg-[#FCEEEA] border border-[#FCEEEA] rounded-xl transition-all"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Main EmoSync Mini Web App Interface */}
          <div className="glass-card shadow-2xl rounded-3xl p-8 border border-white/50 relative overflow-hidden soft-shadow text-left">
            
            {/* Subtle decorative layout blobs */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/5 rounded-full filter blur-xl pointer-events-none" />
            <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-brand-accent/5 rounded-full filter blur-xl pointer-events-none" />

            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-brand-primary-container text-brand-primary mb-3">
                <Smile className="w-6 h-6" />
              </div>
              <h1 className="font-display font-extrabold text-3xl tracking-tight text-brand-secondary-dark font-display">
                EmoSync
              </h1>
              <p className="text-brand-secondary text-sm mt-1 max-w-sm mx-auto">
                How are you feeling today? Your honest check-ins help us craft a supportive worksphere.
              </p>
            </div>

            {/* Existing submission status if they voted */}
            {hasVotedToday && existingRecord && !showConfirmation && (
              <div className="mb-6 p-4 rounded-xl bg-[#F5E6E1]/60 text-[#E29578] border border-dashed border-[#E29578]/40 flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#E29578] mt-0.5 shrink-0" />
                <div className="text-left">
                  <p className="text-xs font-semibold text-amber-900">
                    You already recorded a mood for today ({existingRecord.time})
                  </p>
                  <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                    Selected: <span className="font-bold capitalize">{existingRecord.mood} {existingRecord.emoji}</span>
                    {existingRecord.note && ` — "${existingRecord.note}"`}
                  </p>
                  <p className="text-[10px] text-amber-700/80 mt-1">
                    Submitting a new vote will replace this record.
                  </p>
                </div>
              </div>
            )}

            {/* Success Confirmation Animation Grid */}
            {showConfirmation ? (
              <div className="py-12 px-4 text-center animate-fade-in-up">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-brand-primary-container/60 mb-6">
                  <CheckCircle className="w-12 h-12 text-brand-primary" />
                </div>
                <h2 className="font-display font-bold text-2xl text-brand-secondary-dark mb-2">
                  Daily Pulse Captured!
                </h2>
                <p className="text-brand-secondary text-sm max-w-xs mx-auto mb-4">
                  “Mood submitted successfully”. Thank you for contributing to your team's workplace sentiment tree.
                </p>
                <div className="text-xs text-brand-primary/80 bg-brand-primary-container/40 py-2 px-3 rounded-full inline-flex items-center gap-1.5 font-medium">
                  <span className="w-2 h-2 rounded-full bg-brand-primary animate-ping" />
                  Auto-syncing to analytical dashboard...
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitVote} className="space-y-8 text-left">
                {/* LARGE EMOJI SELECTION BUTTONS */}
                <div>
                  <label id="mood-selector-label" className="block text-sm font-semibold text-brand-secondary-dark mb-4 text-center">
                    Select Your Mood
                  </label>
                  
                  <div className="grid grid-cols-3 gap-4">
                    {/* Happy Mood Button */}
                    <button
                      type="button"
                      onClick={() => handleMoodSelect('happy')}
                      className={`group relative flex flex-col items-center justify-center p-6 rounded-2xl border transition-all duration-300 ${
                        selectedMood === 'happy'
                          ? 'border-brand-primary bg-brand-primary/10 shadow-lg scale-105 ring-2 ring-brand-primary/40'
                          : 'border-gray-200 bg-white hover:border-brand-primary/50 hover:bg-gray-50/50 hover:scale-[1.02]'
                      }`}
                    >
                      <span className={`text-4xl md:text-5xl transition-transform duration-300 ${selectedMood === 'happy' ? 'scale-110 drop-shadow-md' : 'group-hover:scale-115'}`}>
                        😊
                      </span>
                      <span className={`text-xs font-semibold mt-3 tracking-wide transition-colors ${selectedMood === 'happy' ? 'text-brand-primary font-bold' : 'text-brand-secondary group-hover:text-brand-secondary-dark'}`}>
                        Happy
                      </span>
                      {selectedMood === 'happy' && (
                        <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-brand-primary" />
                      )}
                    </button>

                    {/* Normal Mood Button */}
                    <button
                      type="button"
                      onClick={() => handleMoodSelect('normal')}
                      className={`group relative flex flex-col items-center justify-center p-6 rounded-2xl border transition-all duration-300 ${
                        selectedMood === 'normal'
                          ? 'border-brand-accent bg-brand-accent/10 shadow-lg scale-105 ring-2 ring-brand-accent/40'
                          : 'border-gray-200 bg-white hover:border-brand-accent/50 hover:bg-gray-50/50 hover:scale-[1.02]'
                      }`}
                    >
                      <span className={`text-4xl md:text-5xl transition-transform duration-300 ${selectedMood === 'normal' ? 'scale-110 drop-shadow-md' : 'group-hover:scale-115'}`}>
                        😐
                      </span>
                      <span className={`text-xs font-semibold mt-3 tracking-wide transition-colors ${selectedMood === 'normal' ? 'text-amber-700 font-bold' : 'text-brand-secondary group-hover:text-brand-secondary-dark'}`}>
                        Normal
                      </span>
                      {selectedMood === 'normal' && (
                        <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-brand-accent" />
                      )}
                    </button>

                    {/* Unhappy Mood Button */}
                    <button
                      type="button"
                      onClick={() => handleMoodSelect('unhappy')}
                      className={`group relative flex flex-col items-center justify-center p-6 rounded-2xl border transition-all duration-300 ${
                        selectedMood === 'unhappy'
                          ? 'border-brand-error bg-brand-error/10 shadow-lg scale-105 ring-2 ring-brand-error/40'
                          : 'border-gray-200 bg-white hover:border-brand-error/50 hover:bg-gray-50/50 hover:scale-[1.02]'
                      }`}
                    >
                      <span className={`text-4xl md:text-5xl transition-transform duration-300 ${selectedMood === 'unhappy' ? 'scale-110 drop-shadow-md' : 'group-hover:scale-115'}`}>
                        😔
                      </span>
                      <span className={`text-xs font-semibold mt-3 tracking-wide transition-colors ${selectedMood === 'unhappy' ? 'text-brand-error font-bold' : 'text-brand-secondary group-hover:text-brand-secondary-dark'}`}>
                        Unhappy
                      </span>
                      {selectedMood === 'unhappy' && (
                        <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-brand-error" />
                      )}
                    </button>
                  </div>
                </div>

                {/* OPTIONAL COMMENTS */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="mood-explanation" className="text-sm font-semibold text-brand-secondary-dark">
                      Optional Comment (What's on your mind?)
                    </label>
                    <div className={`text-xs font-mono font-medium ${explanation.length > 200 ? 'text-brand-error' : 'text-brand-secondary'}`}>
                      {explanation.length} / 200
                    </div>
                  </div>

                  <textarea
                    id="mood-explanation"
                    rows={3}
                    placeholder={
                      selectedMood === 'happy'
                        ? 'e.g., Busy but productive day, great pairing session!'
                        : selectedMood === 'unhappy'
                        ? 'e.g., Feeling stressed due to tight deadlines...'
                        : 'e.g., Routine day, finished normal sprints successfully.'
                    }
                    value={explanation}
                    onChange={handleExplanationChange}
                    maxLength={220} // Slight breathing room, warning blocks >200
                    className={`w-full px-4 py-3 rounded-xl border bg-white focus:outline-none transition-all resize-none text-sm placeholder:text-gray-400 ${
                      charLimitError 
                        ? 'border-brand-error ring-2 ring-brand-error/20' 
                        : 'border-gray-200 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20'
                    }`}
                  />

                  {charLimitError && (
                    <p className="text-xs text-brand-error font-medium flex items-center gap-1 animate-pulse">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {charLimitError}
                    </p>
                  )}
                </div>

                {/* SUBMIT BUTTON */}
                <div className="pt-2">
                  <button
                    type="submit"
                    id="submit-vote-btn"
                    disabled={!selectedMood || !!charLimitError}
                    className={`w-full py-4 px-6 rounded-xl font-display font-bold text-base transition-all duration-300 shadow-md flex items-center justify-center gap-2 ${
                      !selectedMood || !!charLimitError
                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed shadow-none border border-gray-200'
                        : selectedMood === 'happy'
                        ? 'bg-brand-primary text-white hover:bg-brand-primary/90 hover:scale-[1.01] active:translate-y-px active:shadow-sm'
                        : selectedMood === 'normal'
                        ? 'bg-brand-accent text-white hover:bg-brand-accent/90 hover:scale-[1.01] active:translate-y-px active:shadow-sm'
                        : 'bg-brand-error text-white hover:bg-brand-error/90 hover:scale-[1.01] active:translate-y-px active:shadow-sm'
                    }`}
                  >
                    <Send className="w-4 h-4" />
                    Submit Vote
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* OVERRIDING MODAL PANEL */}
      {showOverridingModal && (
        <div className="fixed inset-0 bg-brand-secondary-dark/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card shadow-2xl rounded-2xl max-w-md w-full p-6 text-left border border-white/60 animate-fade-in-up">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-10 h-10 rounded-full bg-brand-accent/10 flex items-center justify-center text-brand-accent shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-brand-secondary-dark font-display">
                  Already Voted Today
                </h3>
                <p className="text-xs text-brand-secondary mt-1 leading-relaxed">
                  You already submitted a mood of <span className="font-semibold">{existingRecord?.mood} {existingRecord?.emoji}</span> for today.
                  Would you like to overwrite it with your new vote, or keep your existing mood?
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 mt-6 justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowOverridingModal(false);
                  setSelectedMood(null);
                  setExplanation('');
                }}
                className="px-4 py-2 text-xs font-semibold text-brand-secondary hover:bg-gray-100 rounded-lg transition-colors border border-transparent"
              >
                Keep Current Mood
              </button>
              
              <button
                type="button"
                id="overwrite-vote-btn"
                onClick={() => executeSubmit(true)}
                className="px-4 py-2 text-xs font-bold text-white bg-brand-primary hover:bg-brand-primary/95 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Update Mood
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Navigation Link to Admin (Always accessible) */}
      <div className="mt-8 text-center">
        <button
          type="button"
          onClick={onNavigateToAdmin}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-brand-secondary hover:text-brand-primary transition-all rounded-full bg-white/40 hover:bg-white/90 border border-gray-100 hover:border-brand-primary-light"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Are you HR/Admin? Go to the Admin Dashboard
        </button>
      </div>

    </div>
  );
}
