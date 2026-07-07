import { useState, useEffect } from 'react';
import { 
  Sparkles, BookOpen, Clock, BarChart3, FileText, Settings, 
  Lock, Database, Check, ExternalLink, HelpCircle, GraduationCap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import PasscodeGate from './components/PasscodeGate';
import SettingsModal from './components/SettingsModal';
import StudyForm from './components/StudyForm';
import EntriesList from './components/EntriesList';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import ObsidianNotes from './components/ObsidianNotes';
import { isUserAuthenticated, setUserAuthenticated } from './lib/store';
import { getSupabaseKeys } from './lib/supabase';

type TabType = 'session' | 'logs' | 'dashboard' | 'notes';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('session');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [editingEntry, setEditingEntry] = useState<null | import('./types').StudyEntry>(null);

  // Check auth state on mount
  useEffect(() => {
    setIsAuthenticated(isUserAuthenticated());
    const keys = getSupabaseKeys();
    setSupabaseConfigured(keys.isConfigured);
  }, []);

  const handleAuthenticated = () => {
    setIsAuthenticated(true);
    // Double check config status when logging in
    const keys = getSupabaseKeys();
    setSupabaseConfigured(keys.isConfigured);
  };

  const handleLogout = () => {
    setUserAuthenticated(false);
    setIsAuthenticated(false);
  };

  const triggerDataRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  if (!isAuthenticated) {
    return <PasscodeGate onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col font-sans antialiased relative overflow-x-hidden">
      {/* Background premium colored ambient spots */}
      <div className="absolute top-[-10%] left-[10%] w-[600px] h-[600px] bg-indigo-900/15 rounded-full blur-[140px] pointer-events-none"></div>
      <div className="absolute top-[30%] right-[5%] w-[500px] h-[500px] bg-emerald-900/10 rounded-full blur-[150px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[20%] w-[600px] h-[600px] bg-amber-900/10 rounded-full blur-[140px] pointer-events-none"></div>

      {/* Header and Global Navigation */}
      <header className="sticky top-0 z-40 bg-neutral-950/80 backdrop-blur-md border-b border-neutral-900/80 px-4 md:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Logo / Title */}
          <div className="flex items-center space-x-3 select-none">
            <div className="w-10 h-10 bg-gradient-to-tr from-indigo-500 via-purple-500 to-amber-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-neutral-100 flex items-center gap-2">
                Goutham Study Tracker
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
              </h1>
              <p className="text-[10px] text-neutral-500 uppercase tracking-widest font-mono">Telemetry Analytics Vault</p>
            </div>
          </div>

          {/* Tab Navigation Controls with Distinct Vibe Colors */}
          <nav className="flex bg-neutral-900/90 p-1 rounded-2xl border border-neutral-850 w-full sm:w-auto overflow-x-auto shadow-inner">
            {[
              { id: 'session', label: 'Session Log', icon: Clock, activeClass: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-[0_0_12px_rgba(99,102,241,0.08)]' },
              { id: 'logs', label: 'Study Logs', icon: BookOpen, activeClass: 'bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-[0_0_12px_rgba(245,158,11,0.08)]' },
              { id: 'dashboard', label: 'Dashboard', icon: BarChart3, activeClass: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.08)]' },
              { id: 'notes', label: 'Obsidian Notes', icon: FileText, activeClass: 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shadow-[0_0_12px_rgba(6,182,212,0.08)]' },
            ].map((tab) => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as TabType)}
                  className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all duration-300 cursor-pointer ${
                    isActive 
                      ? tab.activeClass
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-850/40 border border-transparent'
                  }`}
                >
                  <TabIcon size={14} className={isActive ? '' : 'text-neutral-500'} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Action and Configuration Buttons */}
          <div className="flex items-center space-x-3 shrink-0">
            {/* Supabase Status Indicator */}
            <div 
              onClick={() => setIsSettingsOpen(true)}
              className={`px-3 py-1.5 rounded-xl border text-[10px] font-mono font-bold flex items-center gap-1.5 cursor-pointer transition-all duration-300 ${
                supabaseConfigured 
                  ? 'bg-emerald-950/30 text-emerald-400 border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.05)]' 
                  : 'bg-amber-950/30 text-amber-400 border-amber-500/30 hover:bg-amber-950/50'
              }`}
              title={supabaseConfigured ? 'Connected to Supabase Cloud' : 'Local Fallback Storage Active - Tap to configure Supabase'}
            >
              <Database size={11} className={supabaseConfigured ? 'animate-pulse' : ''} />
              <span>{supabaseConfigured ? 'CLOUD SYNCED' : 'LOCAL CACHE'}</span>
            </div>

            {/* Settings Trigger */}
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-2.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-850 rounded-xl text-neutral-400 hover:text-neutral-200 transition-colors cursor-pointer hover:border-neutral-700"
              title="Open Config Settings"
            >
              <Settings size={15} />
            </button>
          </div>

        </div>
      </header>

      {/* Primary Application Core View Stage */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 md:px-8 py-8 relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25 }}
            className="w-full"
          >
            {activeTab === 'session' && (
              <StudyForm
                initialEntry={editingEntry || undefined}
                onSuccessSubmit={() => {
                  triggerDataRefresh();
                  setEditingEntry(null);
                  setActiveTab('logs');
                }}
                onCancelEdit={() => {
                  setEditingEntry(null);
                  setActiveTab('logs');
                }}
              />
            )}

            {activeTab === 'logs' && (
              <EntriesList refreshTrigger={refreshTrigger} onEdit={(entry) => {
                setEditingEntry(entry);
                setActiveTab('session');
              }} />
            )}

            {activeTab === 'dashboard' && (
              <AnalyticsDashboard refreshTrigger={refreshTrigger} />
            )}

            {activeTab === 'notes' && (
              <ObsidianNotes />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Styled Premium Footer */}
      <footer className="bg-neutral-950 border-t border-neutral-900 px-4 md:px-8 py-6 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <div>
            <span>© {new Date().getFullYear()} Goutham Study Tracker</span>
          </div>
          <div className="flex items-center space-x-4">
            <span>Available 24/7/365</span>
          </div>
        </div>
      </footer>

      {/* Configuration Settings Modal overlay */}
      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => {
          setIsSettingsOpen(false);
          // Update credentials state on close in case they changed
          const keys = getSupabaseKeys();
          setSupabaseConfigured(keys.isConfigured);
        }} 
        onLogout={handleLogout}
      />
    </div>
  );
}
