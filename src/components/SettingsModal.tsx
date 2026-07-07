import React, { useState, useEffect } from 'react';
import { getSupabaseKeys, saveSupabaseKeys, clearSupabaseKeys } from '../lib/supabase';
import { getStoredPasscode, setStoredPasscode } from '../lib/store';
import { X, Database, Key, Check, Info, AlertTriangle, Clipboard, LogOut } from 'lucide-react';
import { motion } from 'motion/react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
}

export default function SettingsModal({ isOpen, onClose, onLogout }: SettingsModalProps) {
  const [supabaseUrl, setSupabaseUrl] = useState('');
  const [supabaseKey, setSupabaseKey] = useState('');
  const [isConfigured, setIsConfigured] = useState(false);
  
  const [passcode, setPasscode] = useState('');
  const [saveSuccess, setSaveSuccess] = useState<'supabase' | 'passcode' | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  useEffect(() => {
    const keys = getSupabaseKeys();
    setSupabaseUrl(keys.url);
    setSupabaseKey(keys.anonKey);
    setIsConfigured(keys.isConfigured);
    
    setPasscode(getStoredPasscode());
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSaveSupabase = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = supabaseUrl.trim();
    const trimmedKey = supabaseKey.trim();

    if (trimmedUrl && trimmedKey) {
      saveSupabaseKeys(trimmedUrl, trimmedKey);
      setSupabaseUrl(trimmedUrl);
      setSupabaseKey(trimmedKey);
      setIsConfigured(true);
      setSaveSuccess('supabase');
      setTimeout(() => setSaveSuccess(null), 3000);
    }
  };

  const handleClearSupabase = () => {
    clearSupabaseKeys();
    setSupabaseUrl('');
    setSupabaseKey('');
    setIsConfigured(false);
  };

  const handleSavePasscode = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode.trim()) {
      setStoredPasscode(passcode.trim());
      setSaveSuccess('passcode');
      setTimeout(() => setSaveSuccess(null), 3000);
    }
  };

  const sqlSchema = `-- SQL Commands to create tables in Supabase SQL Editor:

-- 1. Create study_entries table
CREATE TABLE IF NOT EXISTS study_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT,
  day TEXT NOT NULL,
  course TEXT NOT NULL,
  subject TEXT NOT NULL,
  topic TEXT NOT NULL,
  brain_function TEXT,
  getting_other_thoughts TEXT,
  environment_disturbance TEXT,
  mood TEXT,
  body_status TEXT,
  writing_practice TEXT,
  laptop_book TEXT,
  motivated TEXT,
  target_achieved TEXT,
  remarks TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 2. Create obsidian_notes table
CREATE TABLE IF NOT EXISTS obsidian_notes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT,
  tags TEXT[] DEFAULT '{}'::TEXT[],
  backlinks TEXT[] DEFAULT '{}'::TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable Realtime for automatic dashboard updates!
alter publication supabase_realtime add table study_entries;
alter publication supabase_realtime add table obsidian_notes;

-- Disable Row Level Security (RLS) to allow client-side anon access
ALTER TABLE study_entries DISABLE ROW LEVEL SECURITY;
ALTER TABLE obsidian_notes DISABLE ROW LEVEL SECURITY;
`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(sqlSchema);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  return (
    <div id="settings-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-2xl bg-neutral-900 border border-neutral-800 rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col font-sans text-neutral-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-neutral-800 bg-neutral-900/50">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-neutral-800 rounded-lg">
              <Database className="w-5 h-5 text-neutral-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">Configuration Settings</h2>
              <p className="text-xs text-neutral-500">Manage database sync and security parameters</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-neutral-800 rounded-xl transition-colors cursor-pointer text-neutral-400 hover:text-neutral-200"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-8 flex-1">
          
          {/* Section 1: Supabase Configuration */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-neutral-400 uppercase tracking-wider flex items-center gap-2">
              <Database size={16} />
              Supabase Database Sync
            </h3>
            
            {!isConfigured ? (
              <div className="p-4 bg-amber-950/20 border border-amber-900/30 rounded-2xl flex items-start gap-3">
                <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={18} />
                <div className="text-xs text-neutral-400 space-y-1">
                  <p className="font-semibold text-amber-200">Local Fallback Active</p>
                  <p>Supabase is not configured yet. The app is saving all entries and notes to your browser's local storage database perfectly offline. Add your Supabase credentials below to sync across all devices.</p>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-emerald-950/20 border border-emerald-900/30 rounded-2xl flex items-start gap-3">
                <Check className="text-emerald-500 shrink-0 mt-0.5" size={18} />
                <div className="text-xs text-neutral-400 space-y-1">
                  <p className="font-semibold text-emerald-200">Supabase Connected & Synchronized</p>
                  <p>All data writes are seamlessly mirrored in real-time between your client and Supabase cloud. Offline changes will automatically cache.</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSaveSupabase} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1.5">Supabase API URL</label>
                <input
                  type="url"
                  value={supabaseUrl}
                  onChange={(e) => setSupabaseUrl(e.target.value)}
                  placeholder="https://xyzcompany.supabase.co"
                  className="w-full px-4 py-3 bg-neutral-950 border border-neutral-800 rounded-xl text-sm focus:outline-none focus:border-neutral-600 transition-colors font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1.5">Supabase Anon Public API Key</label>
                <input
                  type="password"
                  value={supabaseKey}
                  onChange={(e) => setSupabaseKey(e.target.value)}
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  className="w-full px-4 py-3 bg-neutral-950 border border-neutral-800 rounded-xl text-sm focus:outline-none focus:border-neutral-600 transition-colors font-mono"
                  required
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-950 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Check size={14} />
                  Save Connection
                </button>
                {isConfigured && (
                  <button
                    type="button"
                    onClick={handleClearSupabase}
                    className="px-4 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-xl text-xs font-medium transition-colors cursor-pointer"
                  >
                    Disconnect Supabase
                  </button>
                )}
                {saveSuccess === 'supabase' && (
                  <span className="text-emerald-400 text-xs flex items-center animate-fade-in">Saved successfully!</span>
                )}
              </div>
              <p className="text-[11px] text-neutral-500">These credentials are stored locally in this browser, so you will not need to re-enter them on future visits.</p>
            </form>
          </div>

          {/* Section 2: SQL Editor Schema Setup */}
          <div className="p-4 bg-neutral-950 border border-neutral-800 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
                <Info size={14} />
                Required Supabase DB Schema
              </h4>
              <button
                onClick={copyToClipboard}
                className="text-xs text-neutral-400 hover:text-neutral-200 flex items-center gap-1 cursor-pointer transition-colors"
              >
                {copiedSql ? <Check size={12} className="text-emerald-400" /> : <Clipboard size={12} />}
                <span>{copiedSql ? 'Copied' : 'Copy SQL'}</span>
              </button>
            </div>
            <pre className="text-[10px] text-neutral-500 font-mono overflow-x-auto bg-neutral-950/50 p-3 rounded-lg border border-neutral-900/80 max-h-40 overflow-y-auto leading-relaxed">
              {sqlSchema}
            </pre>
          </div>

          <hr className="border-neutral-800" />

          {/* Section 3: Passcode Settings */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-neutral-400 uppercase tracking-wider flex items-center gap-2">
              <Key size={16} />
              Gate Security Passcode
            </h3>
            
            <form onSubmit={handleSavePasscode} className="space-y-4">
              <div className="max-w-xs">
                <label className="block text-xs font-medium text-neutral-400 mb-1.5">Current App Passcode</label>
                <input
                  type="text"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  className="w-full px-4 py-3 bg-neutral-950 border border-neutral-800 rounded-xl text-sm focus:outline-none focus:border-neutral-600 transition-colors font-mono tracking-wider"
                  maxLength={8}
                  required
                />
              </div>

              <div className="flex space-x-3 items-center">
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-100 border border-neutral-700/50 hover:border-neutral-600 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Check size={14} />
                  Update Passcode
                </button>
                {saveSuccess === 'passcode' && (
                  <span className="text-emerald-400 text-xs flex items-center animate-fade-in">Passcode updated successfully!</span>
                )}
              </div>
            </form>
          </div>

          <hr className="border-neutral-800" />

          {/* Section 4: Session Logout */}
          <div className="flex justify-between items-center bg-red-950/10 border border-red-950/40 rounded-2xl p-5">
            <div>
              <h4 className="text-xs font-semibold text-red-300">Lock Application Session</h4>
              <p className="text-[11px] text-neutral-500 mt-0.5">Logs you out and locks the app with your passcode immediately.</p>
            </div>
            <button
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="px-4 py-2.5 bg-red-950 hover:bg-red-900 border border-red-900 text-red-200 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut size={14} />
              Lock Session
            </button>
          </div>

        </div>
      </motion.div>
    </div>
  );
}
