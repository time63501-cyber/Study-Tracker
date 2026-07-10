import React, { useState, useEffect, MouseEvent } from 'react';
import { StudyEntry } from '../types';
import { getEntries, deleteEntry } from '../lib/store';
import { 
  Search, Filter, Calendar, Trash2, ChevronDown, ChevronUp, 
  Clock, Brain, Laptop, Book, BookOpen, AlertCircle, RefreshCw, Smile, Moon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface EntriesListProps {
  refreshTrigger: number;
  globalSearch?: string;
  onEdit?: (entry: StudyEntry) => void;
}

export default function EntriesList({ refreshTrigger, globalSearch = '', onEdit }: EntriesListProps) {
  const [entries, setEntries] = useState<StudyEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [courseFilter, setCourseFilter] = useState<'All' | 'CA' | 'CFA' | 'Hobbies'>('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [localRefresh, setLocalRefresh] = useState(0);

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const data = await getEntries();
        setEntries(data);
      } catch (err) {
        console.error('Failed to load study logs:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [refreshTrigger, localRefresh]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to permanently delete this study session log?')) {
      try {
        await deleteEntry(id);
        setLocalRefresh(prev => prev + 1);
      } catch (err) {
        console.error('Delete failed:', err);
      }
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  // Filter application
  const filteredEntries = entries.filter((entry) => {
    const normalizedSearch = (searchTerm || globalSearch || '').toLowerCase();
    const matchesSearch = 
      entry.subject.toLowerCase().includes(normalizedSearch) ||
      entry.topic.toLowerCase().includes(normalizedSearch) ||
      (entry.remarks || '').toLowerCase().includes(normalizedSearch);

    const matchesCourse = courseFilter === 'All' || entry.course === courseFilter;
    
    // Normalize entry date to YYYY-MM-DD
    const entryDateStr = (() => {
      if (!entry.date) return '';
      const match = entry.date.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
      if (match) {
        const year = match[1];
        const month = match[2].padStart(2, '0');
        const day = match[3].padStart(2, '0');
        return `${year}-${month}-${day}`;
      }
      return entry.date.split('T')[0] || '';
    })();

    const matchesDate = (() => {
      if (!startDate) return true;
      if (!entryDateStr) return false;
      // If only startDate provided, match exact day
      if (startDate && !endDate) {
        return entryDateStr === startDate;
      }
      // If both provided, check inclusive range
      if (startDate && endDate) {
        return entryDateStr >= startDate && entryDateStr <= endDate;
      }
      return true;
    })();

    return matchesSearch && matchesCourse && matchesDate;
  });

  const getMoodEmoji = (mood: string) => {
    switch (mood) {
      case 'Sad': return '😢';
      case 'Happy': return '😊';
      case 'Energetic': return '⚡';
      case 'Motivated': return '🔥';
      case 'Anxious': return '😰';
      default: return '🧠';
    }
  };

  const getBodyStatusEmoji = (status: string) => {
    switch (status) {
      case 'Energetic': return '💪';
      case 'Tired': return '😴';
      case 'Sleepy': return '💤';
      case 'Hungry': return '🍕';
      default: return '🚶';
    }
  };

  return (
    <div id="study-entries-list" className="space-y-6 font-sans">
      
      {/* Search and Filter Panel */}
      <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-3xl space-y-4">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          
          {/* Search Input */}
          <div className="relative w-full md:max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500 w-4.5 h-4.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by subject, chapter, remarks..."
              className="w-full pl-10 pr-4 py-3 bg-neutral-950 border border-neutral-800 rounded-2xl text-sm focus:outline-none focus:border-neutral-600 text-neutral-200 placeholder-neutral-500 transition-colors"
            />
          </div>

          {/* Filter Chips & Date Picker */}
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {/* Course Selector */}
            <div className="flex bg-neutral-950 p-1.5 rounded-2xl border border-neutral-850">
              {(['All', 'CA', 'CFA', 'Hobbies'] as const).map((course) => (
                <button
                  key={course}
                  onClick={() => setCourseFilter(course)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${
                    courseFilter === course
                      ? 'bg-amber-500 text-neutral-950 shadow-md shadow-amber-500/15 font-bold'
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/30'
                  }`}
                >
                  {course}
                </button>
              ))}
            </div>

            {/* Date Range Picker */}
            <div className="relative">
              <div className="flex items-center bg-neutral-950 rounded-2xl border border-neutral-800 px-3 py-1.5 text-neutral-400">
                <Calendar size={14} className="mr-2 text-neutral-500" />
                <button
                  onClick={() => setIsDatePickerOpen(prev => !prev)}
                  className="text-xs text-neutral-200 hover:text-neutral-100"
                >
                  {startDate || endDate ? (
                    <span>{startDate}{endDate ? ` → ${endDate}` : ''}</span>
                  ) : (
                    <span>dd-mm-yyyy</span>
                  )}
                </button>

                <button
                  onClick={() => setLocalRefresh(prev => prev + 1)}
                  className="ml-3 px-3 py-1.5 bg-neutral-950 rounded-xl text-[10px] text-neutral-300 hover:bg-neutral-900 transition-colors"
                  title="Refresh logs"
                >
                  Refresh
                </button>
                {(startDate || endDate) && (
                  <button
                    onClick={() => { setStartDate(''); setEndDate(''); setLocalRefresh(prev => prev + 1); }}
                    className="ml-2 text-[10px] text-red-400 hover:text-red-300 transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>

              {isDatePickerOpen && (
                <div className="absolute z-20 mt-2 right-0 bg-neutral-900 border border-neutral-800 rounded-lg p-3 w-64 shadow-lg">
                  <div className="text-xs text-neutral-400 mb-2">Select date range</div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] text-neutral-500">Start</label>
                      <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full px-2 py-1 bg-neutral-950 border border-neutral-800 rounded-md text-xs text-neutral-200" />
                    </div>
                    <div>
                      <label className="text-[11px] text-neutral-500">End</label>
                      <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full px-2 py-1 bg-neutral-950 border border-neutral-800 rounded-md text-xs text-neutral-200" />
                    </div>
                  </div>
                  <div className="mt-3 flex justify-end gap-2">
                    <button onClick={() => setIsDatePickerOpen(false)} className="px-3 py-1 text-xs text-neutral-300 hover:text-neutral-100">Close</button>
                    <button onClick={() => { setIsDatePickerOpen(false); setLocalRefresh(prev => prev + 1); }} className="px-3 py-1 bg-indigo-600 text-white rounded-md text-xs">Apply</button>
                  </div>
                </div>
              )}
            </div>

            {/* Reload Button */}
            <button
              onClick={() => setLocalRefresh(prev => prev + 1)}
              className="p-2.5 bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 rounded-xl transition-colors text-neutral-400 hover:text-neutral-200 cursor-pointer"
              title="Refresh Logs"
            >
              <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* Loading state */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <RefreshCw className="animate-spin text-neutral-500 w-8 h-8" />
          <p className="text-sm text-neutral-400 font-medium">Fetching research records...</p>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="bg-neutral-900/40 border border-neutral-800/80 rounded-3xl p-16 flex flex-col items-center justify-center text-center">
          <AlertCircle className="w-12 h-12 text-neutral-600 mb-4" />
          <h3 className="text-lg font-bold text-neutral-200 mb-1">No Study Sessions Logged</h3>
          <p className="text-sm text-neutral-400 max-w-sm">
            Either you haven't study-logged yet, or no entries matched your active filters.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider">
            <span>Logged Sessions ({filteredEntries.length})</span>
            <span>Click card to inspect parameters</span>
          </div>

          <div className="grid grid-cols-1 gap-3.5">
            {filteredEntries.map((entry) => {
              const isExpanded = expandedId === entry.id;
              return (
                <motion.div
                  layout="position"
                  key={entry.id}
                  onClick={() => toggleExpand(entry.id)}
                  className={`bg-neutral-900/90 border hover:bg-neutral-900/75 rounded-2xl md:rounded-3xl p-5 md:p-6 transition-all duration-300 cursor-pointer ${
                    isExpanded 
                      ? 'border-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.04)] bg-neutral-900/95' 
                      : 'border-neutral-900 hover:border-neutral-800 shadow-sm'
                  }`}
                >
                  {/* Card Summary Header */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                          entry.course === 'CA' ? 'bg-indigo-950/40 text-indigo-400 border border-indigo-900/30' :
                          entry.course === 'CFA' ? 'bg-amber-950/40 text-amber-400 border border-amber-900/30' :
                          'bg-cyan-950/40 text-cyan-400 border border-cyan-900/30'
                        }`}>
                          {entry.course || 'GENERAL'}
                        </span>
                        
                        <span className="text-xs font-mono text-neutral-400 font-medium">
                          {entry.date}
                        </span>

                        <span className="text-xs text-neutral-500 flex items-center gap-1.5">
                          <Clock size={12} />
                          {entry.start_time} {entry.end_time ? `→ ${entry.end_time}` : '(In Progress)'}
                        </span>

                        <span className="text-xs bg-neutral-950 text-neutral-500 border border-neutral-850 px-2 py-0.5 rounded-md text-[10px]">
                          {entry.day}
                        </span>
                      </div>

                      <h4 className="text-base font-bold text-neutral-100 tracking-tight">
                        {entry.subject}
                      </h4>
                      
                      {entry.topic && (
                        <p className="text-xs font-semibold text-neutral-400 flex items-center gap-1.5">
                          <BookOpen size={12} className="text-neutral-500" />
                          {entry.topic}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1.5 bg-neutral-950 px-2.5 py-1.5 rounded-xl border border-neutral-800/80">
                        <span title={`Mood: ${entry.mood}`}>{getMoodEmoji(entry.mood)}</span>
                        <span title={`Body: ${entry.body_status}`}>{getBodyStatusEmoji(entry.body_status)}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onEdit) onEdit(entry);
                          }}
                          className="p-2 bg-neutral-950 hover:bg-neutral-850 rounded-xl transition-colors border border-neutral-800/60 cursor-pointer"
                          title="Edit Session Log"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>
                        </button>

                        <button
                          onClick={(e) => handleDelete(entry.id, e)}
                          className="p-2 bg-neutral-950 hover:bg-neutral-850 hover:text-red-400 rounded-xl transition-colors border border-neutral-800/60 cursor-pointer"
                          title="Delete Session Log"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      <div className="text-neutral-500">
                        {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </div>
                    </div>
                  </div>

                  {/* Expandable Details Panel */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25 }}
                        className="mt-6 pt-5 border-t border-neutral-800/80 space-y-5 overflow-hidden"
                        onClick={(e) => e.stopPropagation()} // Prevent collapse when clicking details
                      >
                        {/* Parameters Bento Grid */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          <div className="bg-neutral-950 p-3 rounded-xl border border-neutral-800/40 text-xs">
                            <span className="text-[10px] text-neutral-500 block mb-0.5 uppercase tracking-wider">Cognitive Mode</span>
                            <span className="font-semibold text-neutral-300 flex items-center gap-1">
                              <Brain size={12} className="text-neutral-500" />
                              {entry.brain_function || 'Not Logged'}
                            </span>
                          </div>

                          <div className="bg-neutral-950 p-3 rounded-xl border border-neutral-800/40 text-xs">
                            <span className="text-[10px] text-neutral-500 block mb-0.5 uppercase tracking-wider">Study Medium</span>
                            <span className="font-semibold text-neutral-300 flex items-center gap-1">
                              {entry.laptop_book === 'Laptop' ? <Laptop size={12} className="text-neutral-500" /> : <Book size={12} className="text-neutral-500" />}
                              {entry.laptop_book || 'Not Logged'}
                            </span>
                          </div>

                          <div className="bg-neutral-950 p-3 rounded-xl border border-neutral-800/40 text-xs">
                            <span className="text-[10px] text-neutral-500 block mb-0.5 uppercase tracking-wider">Writing Practice</span>
                            <span className={`font-semibold ${entry.writing_practice === 'Yes' ? 'text-emerald-400' : 'text-neutral-400'}`}>
                              {entry.writing_practice || 'No'}
                            </span>
                          </div>

                          <div className="bg-neutral-950 p-3 rounded-xl border border-neutral-800/40 text-xs">
                            <span className="text-[10px] text-neutral-500 block mb-0.5 uppercase tracking-wider">Target Achieved</span>
                            <span className={`font-semibold ${entry.target_achieved === 'Yes' ? 'text-emerald-400' : 'text-red-400'}`}>
                              {entry.target_achieved || 'No'}
                            </span>
                          </div>
                        </div>

                        {/* Distractions & Thoughts parameters */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800/40 text-xs space-y-1">
                            <span className="text-[10px] text-neutral-500 block uppercase tracking-wider">Cognitive Distractions (Thoughts)</span>
                            <p className="text-neutral-200 font-medium">
                              {entry.getting_other_thoughts === 'No' ? 'None - Perfect concentration' : entry.getting_other_thoughts}
                            </p>
                          </div>

                          <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800/40 text-xs space-y-1">
                            <span className="text-[10px] text-neutral-500 block uppercase tracking-wider">Environmental Disturbances</span>
                            <p className="text-neutral-200 font-medium">
                              {entry.environment_disturbance || 'Quiet Environment'}
                            </p>
                          </div>
                        </div>

                        {/* Remarks Box */}
                        <div className="bg-neutral-950 p-4 rounded-2xl border border-neutral-800/60 space-y-1.5">
                          <span className="text-[10px] text-neutral-500 block uppercase tracking-wider font-semibold">Remarks & Session Analysis</span>
                          <p className="text-sm text-neutral-200 leading-relaxed font-sans whitespace-pre-wrap">
                            {entry.remarks || <span className="italic text-neutral-500">No remarks logged.</span>}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
