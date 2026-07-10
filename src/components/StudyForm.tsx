import React, { useState, useEffect } from 'react';
import { StudyEntry } from '../types';
import { getFormDraft, saveFormDraft, clearFormDraft, saveEntry } from '../lib/store';
import { 
  Play, RotateCcw, Save, Sparkles, Check, Trash2, 
  HelpCircle, Clock, BookOpen, AlertCircle, Laptop, Book, Brain, Flame, Zap, Compass
} from 'lucide-react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';

interface StudyFormProps {
  onSuccessSubmit: () => void;
  initialEntry?: import('../types').StudyEntry;
  onCancelEdit?: () => void;
}

export default function StudyForm({ onSuccessSubmit, initialEntry, onCancelEdit }: StudyFormProps) {
  const [formData, setFormData] = useState<Partial<StudyEntry>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'draft' | 'saved' | 'cleared'>('idle');

  // Load draft on mount
  useEffect(() => {
    const draft = getFormDraft();
    if (Object.keys(draft).length > 0) {
      setFormData(draft);
    } else {
      initializeNewSession();
    }
  }, []);

  // Apply initialEntry when prop changes (edit mode)
  useEffect(() => {
    if (initialEntry) {
      setFormData(initialEntry);
      saveFormDraft(initialEntry);
      setSaveStatus('draft');
    }
  }, [initialEntry]);

  // Save draft on every change
  const updateField = (field: keyof StudyEntry, value: any) => {
    const updated = { ...formData, [field]: value };
    
    // Check if remarks field is being updated. If so, update end_time automatically!
    if (field === 'remarks') {
      const currentTime = new Date().toLocaleTimeString('en-US', { hour12: false });
      updated.end_time = currentTime;
    }

    // If user edits start_time manually, update timing of day
    if (field === 'start_time') {
      try {
        const parts = String(value).split(':');
        const hour = parseInt(parts[0], 10);
        updated.day = getTimingOfDay(isNaN(hour) ? new Date().getHours() : hour);
      } catch {
        // ignore
      }
    }

    setFormData(updated);
    saveFormDraft(updated);
    
    setSaveStatus('draft');
    const timer = setTimeout(() => setSaveStatus('idle'), 1500);
    return () => clearTimeout(timer);
  };

  const toTimeInputValue = (time?: string) => {
    if (!time) return '';
    const m = time.match(/^(\d{2}):(\d{2})/);
    if (m) return `${m[1]}:${m[2]}`;
    return '';
  };

  const fromTimeInputValue = (val: string) => {
    if (!val) return '';
    // ensure seconds are present
    if (/^\d{2}:\d{2}$/.test(val)) return `${val}:00`;
    return val;
  };

  const getTimingOfDay = (hour: number): string => {
    if (hour >= 6 && hour < 12) return 'Morning';
    if (hour >= 12 && hour < 17) return 'Afternoon';
    if (hour >= 17 && hour < 21) return 'Evening';
    return 'Night';
  };

  const initializeNewSession = () => {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toLocaleTimeString('en-US', { hour12: false });
    const dayStr = getTimingOfDay(now.getHours());

    const initial: Partial<StudyEntry> = {
      id: crypto.randomUUID(),
      date: dateStr,
      start_time: timeStr,
      end_time: '',
      day: dayStr,
      course: '',
      subject: '',
      topic: '',
      brain_function: '',
      getting_other_thoughts: 'No',
      environment_disturbance: '',
      mood: '',
      body_status: '',
      writing_practice: '',
      laptop_book: '',
      motivated: '',
      target_achieved: '',
      break_time: 0,
      remarks: '',
      created_at: now.toISOString(),
    };

    setFormData(initial);
    saveFormDraft(initial);
  };

  const handleReset = () => {
    if (window.confirm('Are you sure you want to discard the current draft and start a fresh study session?')) {
      clearFormDraft();
      initializeNewSession();
      setSaveStatus('cleared');
      setTimeout(() => setSaveStatus('idle'), 2000);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Validate minimal fields
      const entry: StudyEntry = {
        id: formData.id || crypto.randomUUID(),
        date: formData.date || new Date().toISOString().split('T')[0],
        start_time: formData.start_time || new Date().toLocaleTimeString('en-US', { hour12: false }),
        end_time: formData.end_time || '',
        day: formData.day || 'Morning',
        course: formData.course || '',
        subject: formData.subject || 'General Study',
        topic: formData.topic || 'Revision',
        brain_function: formData.brain_function || '',
        getting_other_thoughts: formData.getting_other_thoughts || 'No',
        environment_disturbance: formData.environment_disturbance || 'None',
        mood: formData.mood || 'Focused',
        body_status: formData.body_status || 'Energetic',
        writing_practice: formData.writing_practice || '',
        laptop_book: formData.laptop_book || '',
        motivated: formData.motivated || '',
        target_achieved: formData.target_achieved || '',
        break_time: Number(formData.break_time) || 0,
        remarks: formData.remarks || '',
        created_at: formData.created_at || new Date().toISOString(),
      };

      await saveEntry(entry);
      
      // Celebrate with vivid dark-suited colors!
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#6366f1', '#10b981', '#f59e0b', '#3b82f6', '#ffffff'],
      });

      // Clear Form and Draft
      clearFormDraft();
      setSaveStatus('saved');
      initializeNewSession();
      
      setTimeout(() => {
        setSaveStatus('idle');
        onSuccessSubmit();
      }, 1000);

    } catch (error) {
      console.error('Submit failed:', error);
      alert('Error saving study entry. Please check configuration.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="study-submission-form" className="space-y-8 font-sans max-w-4xl mx-auto pb-12">
      {/* Header and status indicators */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-neutral-900/80 border border-indigo-500/10 p-6 rounded-3xl gap-4 backdrop-blur-sm shadow-[0_0_25px_rgba(99,102,241,0.02)]">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-neutral-100 flex items-center gap-2">
            <Sparkles className="text-indigo-400 w-6 h-6 animate-pulse" />
            Active Session Log
          </h2>
          <p className="text-sm text-neutral-400 mt-1">
            Fill in details as you progress. Your changes are automatically stored locally.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 bg-neutral-950 border border-neutral-800/80 rounded-xl text-xs flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${saveStatus === 'draft' ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`}></span>
            <span className="text-neutral-300">
              {saveStatus === 'draft' ? 'Saving Draft...' : 'Draft Restored & Auto-Saved'}
            </span>
          </div>

          <button
            onClick={handleReset}
            type="button"
            className="p-2 bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 rounded-xl transition-all text-neutral-400 hover:text-red-400 cursor-pointer"
            title="Discard session and start fresh"
          >
            <RotateCcw size={16} />
          </button>
          {initialEntry && (
            <button
              onClick={() => {
                if (onCancelEdit) onCancelEdit();
              }}
              type="button"
              className="p-2 bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 rounded-xl transition-all text-neutral-400 hover:text-yellow-400 cursor-pointer"
              title="Cancel edit and return"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Row 1: Automatic Fields Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-neutral-900/50 border border-neutral-800/60 p-4 rounded-2xl relative overflow-hidden group">
            <div className="absolute right-3 top-3 text-neutral-800 group-hover:text-neutral-700 transition-colors">
              <Clock size={20} />
            </div>
            <label className="block text-xs font-medium text-neutral-500 uppercase tracking-wider mb-1">Session Date</label>
            <div className="text-sm font-semibold font-mono text-neutral-200">{formData.date || 'Auto-Generating'}</div>
            <span className="text-[10px] text-neutral-600 block mt-1">Automatically set</span>
          </div>

          <div className="bg-neutral-900/50 border border-neutral-800/60 p-4 rounded-2xl relative overflow-hidden group">
            <div className="absolute right-3 top-3 text-neutral-800 group-hover:text-neutral-700 transition-colors">
              <Play size={20} className="text-neutral-600" />
            </div>
            <label className="block text-xs font-medium text-neutral-500 uppercase tracking-wider mb-1">Start Time</label>
            {initialEntry ? (
              <input
                type="time"
                value={toTimeInputValue(formData.start_time)}
                onChange={(e) => updateField('start_time', fromTimeInputValue(e.target.value))}
                className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-sm font-mono text-neutral-200"
              />
            ) : (
              <div className="text-sm font-semibold font-mono text-neutral-200">{formData.start_time || 'Auto-Generating'}</div>
            )}
            <span className="text-[10px] text-neutral-600 block mt-1">Automatically set</span>
          </div>

          <div className="bg-neutral-900/50 border border-neutral-800/60 p-4 rounded-2xl relative overflow-hidden group">
            <div className="absolute right-3 top-3 text-neutral-800 group-hover:text-neutral-700 transition-colors">
              <Clock size={20} />
            </div>
            <label className="block text-xs font-medium text-neutral-500 uppercase tracking-wider mb-1">End Time</label>
            {initialEntry ? (
              <input
                type="time"
                value={toTimeInputValue(formData.end_time)}
                onChange={(e) => updateField('end_time', fromTimeInputValue(e.target.value))}
                className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-sm font-mono text-neutral-200"
              />
            ) : (
              <div className="text-sm font-semibold font-mono text-neutral-200">
                {formData.end_time ? (
                  <span className="text-emerald-400 flex items-center gap-1.5 font-mono">
                    {formData.end_time}
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  </span>
                ) : (
                  <span className="text-neutral-500 italic text-xs">Awaiting remarks...</span>
                )}
              </div>
            )}
            <span className="text-[10px] text-neutral-600 block mt-1">Captures when Remarks change</span>
          </div>

          <div className="bg-neutral-900/50 border border-neutral-800/60 p-4 rounded-2xl relative overflow-hidden group">
            <div className="absolute right-3 top-3 text-neutral-800 group-hover:text-neutral-700 transition-colors">
              <Compass size={20} />
            </div>
            <label className="block text-xs font-medium text-neutral-500 uppercase tracking-wider mb-1">Timing of Day</label>
            <div className="text-sm font-semibold text-neutral-200">{formData.day || 'Auto-Generating'}</div>
            <span className="text-[10px] text-neutral-600 block mt-1">Based on Start Time</span>
          </div>
        </div>

        {/* Row 2: Core Topic & Subject Section (Card Panel) */}
        <div className="bg-neutral-900 border border-neutral-800 p-6 rounded-3xl space-y-5">
          <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-widest flex items-center gap-1.5 mb-2">
            <BookOpen size={14} />
            Course & Subject Parameters
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5 uppercase tracking-wider">Course *</label>
              <div className="flex gap-2">
                {(['CA', 'CFA', 'Hobbies'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => updateField('course', opt)}
                    className={`flex-1 py-3 px-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer duration-200 ${
                      formData.course === opt
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-500/25 font-bold'
                        : 'bg-neutral-950 text-neutral-400 border-neutral-850 hover:bg-neutral-900 hover:text-neutral-200'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={formData.course || ''}
                onChange={(e) => updateField('course', e.target.value)}
                placeholder="Or type another course..."
                className="w-full mt-3 px-4 py-3 bg-neutral-950 border border-neutral-850 rounded-xl text-sm focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/10 text-neutral-100 transition-all duration-200"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5 uppercase tracking-wider">Subject Title *</label>
              <input
                type="text"
                value={formData.subject || ''}
                onChange={(e) => updateField('subject', e.target.value)}
                placeholder="e.g. Audit / Equity / Lore Study"
                className="w-full px-4 py-3 bg-neutral-950 border border-neutral-850 rounded-xl text-sm focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/10 text-neutral-100 transition-all duration-200"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5 uppercase tracking-wider">Topic / Chapter Name</label>
              <input
                type="text"
                value={formData.topic || ''}
                onChange={(e) => updateField('topic', e.target.value)}
                placeholder="e.g. Chapter 4 Valuation Methods"
                className="w-full px-4 py-3 bg-neutral-950 border border-neutral-850 rounded-xl text-sm focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/10 text-neutral-100 transition-all duration-200"
              />
            </div>
          </div>
        </div>

        {/* Row 3: Research Parameters (Mind & Performance Metrics) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Column A: Cognitive Parameters */}
          <div className="bg-neutral-900 border border-neutral-800 p-6 rounded-3xl space-y-5">
            <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-widest flex items-center gap-1.5 mb-2">
              <Brain size={14} className="text-neutral-500" />
              Cognitive Performance
            </h3>

            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">Brain Function Demanded</label>
              <div className="grid grid-cols-2 gap-3">
                {(['Analytical', 'Memorising'] as const).map((bf) => (
                  <button
                    key={bf}
                    type="button"
                    onClick={() => updateField('brain_function', bf)}
                    className={`py-3 px-3 rounded-xl text-xs font-medium border transition-all duration-200 cursor-pointer ${
                      formData.brain_function === bf
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-500/20'
                        : 'bg-neutral-950 text-neutral-400 border-neutral-850 hover:bg-neutral-900 hover:text-neutral-200'
                    }`}
                  >
                    {bf}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={formData.brain_function || ''}
                onChange={(e) => updateField('brain_function', e.target.value)}
                placeholder="Or type another brain function..."
                className="w-full mt-3 px-4 py-3 bg-neutral-950 border border-neutral-850 rounded-xl text-sm focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/10 text-neutral-100 transition-all duration-200"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">Getting thoughts other than studies? (Past etc.)</label>
              <div className="grid grid-cols-5 gap-2">
                {(['No', 'Mild', 'Heavy'] as const).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => updateField('getting_other_thoughts', val)}
                    className={`py-2.5 rounded-xl text-xs font-medium border transition-all duration-200 cursor-pointer col-span-1 ${
                      formData.getting_other_thoughts === val
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-500/20'
                        : 'bg-neutral-950 text-neutral-400 border-neutral-850 hover:bg-neutral-900 hover:text-neutral-200'
                    }`}
                  >
                    {val}
                  </button>
                ))}
                <input
                  type="text"
                  value={['No', 'Mild', 'Heavy'].includes(formData.getting_other_thoughts || 'No') ? '' : (formData.getting_other_thoughts || '')}
                  onChange={(e) => updateField('getting_other_thoughts', e.target.value)}
                  placeholder="Or describe..."
                  className="px-3 py-2 bg-neutral-950 border border-neutral-850 rounded-xl text-xs text-neutral-200 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/10 transition-all col-span-2"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">Environment Disturbance (TV, Mobile, shouting etc.)</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {['None', 'Quiet', 'Mobile Notifications', 'TV Sounds', 'People Shouting'].map((dist) => (
                  <button
                    key={dist}
                    type="button"
                    onClick={() => updateField('environment_disturbance', dist)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-semibold border transition-all duration-200 cursor-pointer ${
                      formData.environment_disturbance === dist
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-500/10'
                        : 'bg-neutral-950 text-neutral-400 border-neutral-850 hover:bg-neutral-900 hover:text-neutral-200'
                    }`}
                  >
                    {dist}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={formData.environment_disturbance || ''}
                onChange={(e) => updateField('environment_disturbance', e.target.value)}
                placeholder="Describe disturbance sound / noise..."
                className="w-full px-3 py-2.5 bg-neutral-950 border border-neutral-850 rounded-xl text-xs focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/10 text-neutral-100 transition-all duration-200"
              />
            </div>
          </div>

          {/* Column B: Mood & Body status */}
          <div className="bg-neutral-900 border border-neutral-800 p-6 rounded-3xl space-y-5">
            <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-widest flex items-center gap-1.5 mb-2">
              <Flame size={14} className="text-neutral-500" />
              Emotional & Physical State
            </h3>

            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-2">Current Mood</label>
              <div className="grid grid-cols-5 gap-2">
                {[
                  { value: 'Sad', label: '😢 Sad' },
                  { value: 'Happy', label: '😊 Happy' },
                  { value: 'Energetic', label: '⚡ Energetic' },
                  { value: 'Motivated', label: '🔥 Motivated' },
                  { value: 'Anxious', label: '😰 Anxious' }
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => updateField('mood', item.value)}
                    className={`py-2 rounded-lg text-xs font-medium border transition-all duration-200 cursor-pointer text-center ${
                      formData.mood === item.value
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-500/10 font-semibold'
                        : 'bg-neutral-950 text-neutral-400 border-neutral-850 hover:bg-neutral-900 hover:text-neutral-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={['Sad', 'Happy', 'Energetic', 'Motivated', 'Anxious'].includes(formData.mood || '') ? '' : (formData.mood || '')}
                onChange={(e) => updateField('mood', e.target.value)}
                placeholder="Or type other custom mood..."
                className="w-full px-3 py-2 bg-neutral-950 border border-neutral-850 rounded-xl text-xs mt-2 text-neutral-200 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/10 transition-all duration-200"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-2">Physical Body Status</label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { value: 'Energetic', label: '💪 Energetic' },
                  { value: 'Tired', label: '😴 Tired' },
                  { value: 'Sleepy', label: '💤 Sleepy' },
                  { value: 'Hungry', label: '🍕 Hungry' }
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => updateField('body_status', item.value)}
                    className={`py-2 rounded-lg text-xs font-medium border transition-all duration-200 cursor-pointer text-center ${
                      formData.body_status === item.value
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-500/10 font-semibold'
                        : 'bg-neutral-950 text-neutral-400 border-neutral-850 hover:bg-neutral-900 hover:text-neutral-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={['Energetic', 'Tired', 'Sleepy', 'Hungry'].includes(formData.body_status || '') ? '' : (formData.body_status || '')}
                onChange={(e) => updateField('body_status', e.target.value)}
                placeholder="Or type other custom physical state..."
                className="w-full px-3 py-2 bg-neutral-950 border border-neutral-850 rounded-xl text-xs mt-2 text-neutral-200 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/10 transition-all duration-200"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1">Break Time (minutes)</label>
              <input
                type="number"
                min="0"
                value={formData.break_time ?? 0}
                onChange={(e) => updateField('break_time', Number(e.target.value))}
                placeholder="e.g. 15"
                className="w-full px-3 py-2 bg-neutral-950 border border-neutral-850 rounded-xl text-xs mt-2 text-neutral-200 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/10 transition-all duration-200"
              />
            </div>

            {/* Binary Picker Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1">Writing Practice</label>
                <div className="flex gap-1.5 bg-neutral-950 p-1 rounded-xl border border-neutral-850">
                  {['Yes', 'No'].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => updateField('writing_practice', opt)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 cursor-pointer ${
                        formData.writing_practice === opt
                          ? 'bg-indigo-600 text-white shadow-md'
                          : 'text-neutral-500 hover:text-neutral-300'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1">Study Medium</label>
                <div className="flex gap-1.5 bg-neutral-950 p-1 rounded-xl border border-neutral-850">
                  {[
                    { value: 'Laptop', icon: Laptop },
                    { value: 'Book', icon: Book }
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateField('laptop_book', opt.value)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 flex items-center justify-center gap-1 cursor-pointer ${
                        formData.laptop_book === opt.value
                          ? 'bg-indigo-600 text-white shadow-md'
                          : 'text-neutral-500 hover:text-neutral-300'
                      }`}
                    >
                      <opt.icon size={12} />
                      {opt.value}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Row 4: Study Outcomes & Remarks (Dynamic Auto-timing update) */}
        <div className="bg-neutral-900 border border-neutral-800 p-6 rounded-3xl space-y-5">
          <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-widest flex items-center gap-1.5 mb-2">
            <Zap size={14} className="text-neutral-500" />
            Session Outcome & Remarks
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-2">
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">Kept Motivated Throughout?</label>
              <div className="flex gap-2">
                {['Yes', 'No'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => updateField('motivated', opt)}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-medium border transition-all duration-200 cursor-pointer ${
                      formData.motivated === opt
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-500/20'
                        : 'bg-neutral-950 text-neutral-400 border-neutral-850 hover:bg-neutral-900 hover:text-neutral-200'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={formData.motivated || ''}
                onChange={(e) => updateField('motivated', e.target.value)}
                placeholder="Or type another motivation outcome..."
                className="w-full mt-3 px-4 py-3 bg-neutral-950 border border-neutral-850 rounded-xl text-sm focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/10 text-neutral-100 transition-all duration-200"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">Target Achieved?</label>
              <div className="flex gap-2">
                {['Yes', 'No'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => updateField('target_achieved', opt)}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-medium border transition-all duration-200 cursor-pointer ${
                      formData.target_achieved === opt
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-500/20'
                        : 'bg-neutral-950 text-neutral-400 border-neutral-850 hover:bg-neutral-900 hover:text-neutral-200'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={formData.target_achieved || ''}
                onChange={(e) => updateField('target_achieved', e.target.value)}
                placeholder="Or type another target result..."
                className="w-full mt-3 px-4 py-3 bg-neutral-950 border border-neutral-850 rounded-xl text-sm focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/10 text-neutral-100 transition-all duration-200"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5 uppercase tracking-wider flex items-center justify-between">
              <span>Remarks & Session Notes *</span>
              <span className="text-[10px] text-amber-500 lowercase tracking-normal flex items-center gap-1">
                <AlertCircle size={10} className="text-amber-400" />
                Typing here automatically registers End Time!
              </span>
            </label>
            <textarea
              value={formData.remarks || ''}
              onChange={(e) => updateField('remarks', e.target.value)}
              placeholder="Explain cause and effect relationship of your study environment, what you achieved, any distractions or emotional triggers, etc."
              rows={4}
              className="w-full px-4 py-3 bg-neutral-950 border border-neutral-850 rounded-xl text-sm focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/10 text-neutral-100 transition-all duration-200 resize-y"
              required
            ></textarea>
          </div>
        </div>

        {/* Submit Buttons */}
        <div className="flex justify-end gap-3">
          <button
            type="submit"
            disabled={isSubmitting}
            className={`px-8 py-4 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-bold rounded-2xl transition-all duration-300 shadow-lg shadow-indigo-500/15 hover:shadow-indigo-500/25 flex items-center gap-2 cursor-pointer ${
              isSubmitting ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <Save size={18} />
            <span>{isSubmitting ? 'Submitting Entry...' : 'Submit Session Log'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
