import React, { useState, useMemo } from 'react';
import { 
  Search, SlidersHorizontal, ChevronLeft, ChevronRight, Sparkles, Filter, 
  Trash2, Download, AlertCircle, Smile, Meh, Frown, Check, ArrowUpDown, RefreshCcw, HelpCircle
} from 'lucide-react';
import { MoodRecord, MoodType } from '../types';

interface MoodHistoryProps {
  records: MoodRecord[];
  onDeleteRecord?: (id: string) => void;
  onClearAllRecords?: () => void;
}

export default function MoodHistory({ records, onDeleteRecord, onClearAllRecords }: MoodHistoryProps) {
  // Query filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMoodFilter, setSelectedMoodFilter] = useState<string>('all');
  const [startDateStr, setStartDateStr] = useState('');
  const [endDateStr, setEndDateStr] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest'>('newest');

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Reset pagination when filters change
  const handleFilterChange = (setterFn: (v: any) => void, val: any) => {
    setterFn(val);
    setCurrentPage(1);
  };

  // Filtered and Sorted Records
  const processedRecords = useMemo(() => {
    let result = [...records];

    // Search query matches: Employee name, or note explanation
    if (searchTerm.trim() !== '') {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        r => r.employeeName.toLowerCase().includes(term) || 
             r.note.toLowerCase().includes(term) ||
             r.mood.toLowerCase().includes(term) ||
             r.date.includes(term)
      );
    }

    // Mood type filter
    if (selectedMoodFilter !== 'all') {
      result = result.filter(r => r.mood === selectedMoodFilter);
    }

    // Date range filter
    if (startDateStr) {
      result = result.filter(r => r.date >= startDateStr);
    }
    if (endDateStr) {
      result = result.filter(r => r.date <= endDateStr);
    }

    // Sort
    result.sort((a, b) => {
      const dateTimeA = new Date(`${a.date}T${a.time}`);
      const dateTimeB = new Date(`${b.date}T${b.time}`);
      
      if (sortBy === 'newest') {
        return dateTimeB.getTime() - dateTimeA.getTime();
      } else {
        return dateTimeA.getTime() - dateTimeB.getTime();
      }
    });

    return result;
  }, [records, searchTerm, selectedMoodFilter, startDateStr, endDateStr, sortBy]);

  // Paginated Records
  const paginatedRecords = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return processedRecords.slice(startIndex, startIndex + pageSize);
  }, [processedRecords, currentPage, pageSize]);

  // Pagination bounds
  const totalPages = Math.ceil(processedRecords.length / pageSize) || 1;

  // Clear filters
  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedMoodFilter('all');
    setStartDateStr('');
    setEndDateStr('');
    setSortBy('newest');
    setCurrentPage(1);
  };

  // Export to CSV helper
  const handleExportCSV = () => {
    if (processedRecords.length === 0) return;
    
    // CSV Header
    const headers = ['Date', 'Time', 'Employee Name', 'Mood State', 'Emoji', 'Comment note'];
    const csvRows = [headers.join(',')];

    for (const row of processedRecords) {
      const values = [
        row.date,
        row.time,
        `"${row.employeeName.replace(/"/g, '""')}"`,
        row.mood,
        row.emoji,
        `"${row.note.replace(/"/g, '""')}"`
      ];
      csvRows.push(values.join(','));
    }

    const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `emosync_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 text-left">
      {/* Header section with exporting details */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 bg-white rounded-2xl border border-gray-150 soft-shadow">
        <div>
          <h2 className="font-display font-extrabold text-xl text-brand-secondary-dark flex items-center gap-2">
            📊 Mood Registry Log
          </h2>
          <p className="text-xs text-brand-secondary mt-0.5">
            Query, manage, and audit employee daily entries. You have configured LocalStorage database synchronization.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onClearAllRecords && records.length > 0 && (
            <button
              onClick={() => {
                if(confirm("Are you sure you want to trigger a data erase? This deletes all records in localStorage.")) {
                  onClearAllRecords();
                }
              }}
              className="px-3 py-2 rounded-xl text-xs font-semibold border border-rose-200 text-brand-error hover:bg-rose-50 transition-colors flex items-center gap-1.5"
              title="Delete all data"
            >
              <Trash2 className="w-3.5 h-3.5" /> Wipe Database
            </button>
          )}

          <button
            onClick={handleExportCSV}
            disabled={processedRecords.length === 0}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm ${
              processedRecords.length === 0
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-brand-primary text-white hover:bg-brand-primary/95 hover:scale-[1.01]'
            }`}
          >
            <Download className="w-3.5 h-3.5" /> Export filtered CSV
          </button>
        </div>
      </div>

      {/* FILTER PANEL */}
      <div className="bg-white rounded-2xl p-6 border border-gray-200/80 soft-shadow space-y-4">
        <h3 className="text-xs font-bold text-brand-secondary-dark uppercase tracking-widest flex items-center gap-1.5">
          <SlidersHorizontal className="w-4 h-4 text-brand-primary" /> Database Query Controls
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* SEARCH BAR */}
          <div className="md:col-span-4 relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 pointer-events-none">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              id="mood-search-input"
              placeholder="Search employee, comments, dates..."
              value={searchTerm}
              onChange={(e) => handleFilterChange(setSearchTerm, e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 bg-slate-50/50"
            />
          </div>

          {/* MOOD TYPE DROPDOWN */}
          <div className="md:col-span-2 relative">
            <select
              id="mood-filter-select"
              value={selectedMoodFilter}
              onChange={(e) => handleFilterChange(setSelectedMoodFilter, e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary/10 bg-slate-50/50 cursor-pointer font-sans"
            >
              <option value="all">🎭 All Mood Types</option>
              <option value="happy">😊 Happy</option>
              <option value="normal">😐 Normal</option>
              <option value="unhappy">😔 Unhappy</option>
            </select>
          </div>

          {/* START DATE */}
          <div className="md:col-span-2 space-y-1">
            <input
              type="date"
              id="start-date-input"
              aria-label="Start date filter"
              value={startDateStr}
              onChange={(e) => handleFilterChange(setStartDateStr, e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary/10 bg-slate-50/50 font-sans"
            />
          </div>

          {/* END DATE */}
          <div className="md:col-span-2 space-y-1">
            <input
              type="date"
              id="end-date-input"
              aria-label="End date filter"
              value={endDateStr}
              onChange={(e) => handleFilterChange(setEndDateStr, e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary/10 bg-slate-50/50 font-sans"
            />
          </div>

          {/* SORT BY */}
          <div className="md:col-span-2">
            <select
              id="sort-order-select"
              value={sortBy}
              onChange={(e) => handleFilterChange(setSortBy, e.target.value as any)}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary/10 bg-slate-50/50 cursor-pointer font-sans"
            >
              <option value="newest">🕒 Newest First</option>
              <option value="oldest">🕡 Oldest First</option>
            </select>
          </div>
        </div>

        {/* Query status label */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100">
          <div className="text-[11px] text-brand-secondary">
            Showing <span className="font-bold text-brand-secondary-dark">{processedRecords.length}</span> of{' '}
            <span className="font-bold text-brand-secondary-dark">{records.length}</span> recorded logs
          </div>

          {(searchTerm || selectedMoodFilter !== 'all' || startDateStr || endDateStr) && (
            <button
              onClick={handleResetFilters}
              className="text-xs text-brand-primary hover:text-brand-primary/80 font-semibold flex items-center gap-1 bg-brand-primary-container/20 px-2.5 py-1 rounded-full border border-brand-primary-container"
            >
              <RefreshCcw className="w-3 h-3" /> Clear query parameters
            </button>
          )}
        </div>
      </div>

      {/* TABLE DATA SHELF */}
      <div className="bg-white rounded-2xl border border-gray-200/80 soft-shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-gray-100 bg-slate-50/80 text-[10px] uppercase font-bold text-brand-secondary tracking-widest">
                <th className="py-4 px-6">Employee Name</th>
                <th className="py-4 px-4">Date</th>
                <th className="py-4 px-4">Clock Time</th>
                <th className="py-4 px-4">Daily Feeling</th>
                <th className="py-4 px-6 w-1/3">Qualitative Explanation Note</th>
                {onDeleteRecord && <th className="py-4 px-4 text-center">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs font-sans">
              {paginatedRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-brand-secondary">
                    <div className="flex flex-col items-center justify-center max-w-sm mx-auto">
                      <AlertCircle className="w-8 h-8 text-slate-300 mb-2" />
                      <p className="font-semibold text-brand-secondary-dark">No records found matching filters.</p>
                      <p className="text-[11px] mt-0.5 text-gray-400">Try adjusting your query, wiping the filters, or submitting new logs in the mini-app.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/30 transition-colors">
                    {/* Employee Name */}
                    <td className="py-4 px-6 font-bold text-brand-secondary-dark flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-sm shrink-0 border border-white">
                        {item.emoji}
                      </div>
                      <span className="truncate">{item.employeeName}</span>
                    </td>
                    
                    {/* Date */}
                    <td className="py-4 px-4 text-brand-secondary font-medium">
                      {item.date}
                    </td>

                    {/* Time */}
                    <td className="py-4 px-4 text-gray-400 font-mono">
                      {item.time}
                    </td>

                    {/* Mood */}
                    <td className="py-4 px-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                        item.mood === 'happy' ? 'bg-brand-primary-container text-brand-primary' :
                        item.mood === 'normal' ? 'bg-brand-accent-container text-amber-800' :
                        'bg-brand-error-container text-brand-error'
                      }`}>
                        {item.mood}
                      </span>
                    </td>

                    {/* Note */}
                    <td className="py-4 px-6 text-brand-secondary font-normal italic break-words leading-relaxed">
                      {item.note ? (
                        <span>"{item.note}"</span>
                      ) : (
                        <span className="text-gray-300 not-italic">No comment included</span>
                      )}
                    </td>

                    {/* Actions */}
                    {onDeleteRecord && (
                      <td className="py-4 px-4 text-center">
                        <button
                          onClick={() => {
                            if (confirm(`Remove mood submission for ${item.employeeName} on ${item.date}?`)) {
                              onDeleteRecord(item.id);
                            }
                          }}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-brand-error hover:bg-rose-50 transition-colors"
                          title="Delete record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION PANEL FOOTER */}
        {processedRecords.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-4 font-sans text-xs">
            <div className="flex items-center gap-2">
              <span className="text-brand-secondary">Rows per page:</span>
              <select
                id="pagination-rows-select"
                value={pageSize}
                onChange={(e) => handleFilterChange(setPageSize, parseInt(e.target.value))}
                className="px-2 py-1 border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-brand-primary text-xs cursor-pointer"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>

            <div className="flex items-center gap-4">
              <span className="text-brand-secondary">
                Page <span className="font-bold text-brand-secondary-dark">{currentPage}</span> of{' '}
                <span className="font-bold text-brand-secondary-dark">{totalPages}</span>
              </span>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className={`p-1.5 rounded-md border border-gray-200 transition-colors ${
                    currentPage === 1
                      ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
                      : 'bg-white text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className={`p-1.5 rounded-md border border-gray-200 transition-colors ${
                    currentPage === totalPages
                      ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
                      : 'bg-white text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
