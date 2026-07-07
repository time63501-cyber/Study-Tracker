import React, { useState } from 'react';
import { getStoredPasscode, setUserAuthenticated } from '../lib/store';
import { Lock, Eye, EyeOff, ShieldCheck, HelpCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface PasscodeGateProps {
  onAuthenticated: () => void;
}

export default function PasscodeGate({ onAuthenticated }: PasscodeGateProps) {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState(false);
  const [showPasscode, setShowPasscode] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const correctCode = getStoredPasscode();
    
    if (passcode === correctCode) {
      setUserAuthenticated(true, rememberMe);
      onAuthenticated();
    } else {
      setError(true);
      setPasscode('');
      setTimeout(() => setError(false), 600);
    }
  };

  const handleKeypadClick = (num: string) => {
    if (passcode.length < 8) {
      setPasscode(prev => prev + num);
    }
  };

  const handleBackspace = () => {
    setPasscode(prev => prev.slice(0, -1));
  };

  return (
    <div id="passcode-gate" className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col justify-center items-center px-4 relative overflow-hidden font-sans">
      {/* Background ambient spots */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-indigo-950/15 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-purple-950/10 rounded-full blur-[120px] pointer-events-none"></div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md bg-neutral-900/60 border border-neutral-800/80 backdrop-blur-xl p-8 rounded-3xl shadow-2xl flex flex-col items-center"
      >
        <div className="w-16 h-16 bg-gradient-to-tr from-indigo-500/10 to-purple-500/10 rounded-2xl flex items-center justify-center border border-indigo-500/20 mb-6 shadow-lg shadow-indigo-500/5">
          <Lock className="w-8 h-8 text-indigo-400" />
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-neutral-100 text-center mb-2">
          Secure Access Gate
        </h1>
        <p className="text-sm text-neutral-400 text-center mb-8">
          Enter your security passcode to access the study tracker
        </p>

        <form onSubmit={handleSubmit} className="w-full flex flex-col items-center">
          <div className="relative w-full mb-6">
            <input
              type={showPasscode ? 'text' : 'password'}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="••••••••"
              className={`w-full py-4 px-5 pr-12 bg-neutral-950 border rounded-2xl text-center text-xl font-mono tracking-widest focus:outline-none transition-all duration-300 ${
                error 
                  ? 'border-red-500 text-red-500 animate-shake' 
                  : 'border-neutral-850 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 text-neutral-100'
              }`}
              maxLength={8}
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShowPasscode(!showPasscode)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 transition-colors"
            >
              {showPasscode ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-xs text-red-400 font-medium mb-4"
            >
              Incorrect passcode. Please try again.
            </motion.p>
          )}

          {/* Keypad for mobile/touch friendly entry */}
          <div className="grid grid-cols-3 gap-3 w-full max-w-[280px] mb-6">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => handleKeypadClick(num)}
                className="h-14 bg-neutral-800/25 hover:bg-neutral-800/75 active:bg-neutral-700/80 text-lg font-medium rounded-xl border border-neutral-850 hover:border-neutral-700/50 transition-all flex items-center justify-center cursor-pointer"
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleKeypadClick('0')}
              className="h-14 bg-neutral-800/25 hover:bg-neutral-800/75 active:bg-neutral-700/80 text-lg font-medium rounded-xl border border-neutral-850 hover:border-neutral-700/50 transition-all flex items-center justify-center cursor-pointer col-start-2"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              className="h-14 text-sm font-medium rounded-xl hover:bg-neutral-800/30 text-neutral-400 hover:text-neutral-200 transition-colors flex items-center justify-center cursor-pointer"
            >
              Delete
            </button>
          </div>

          <div className="flex items-center space-x-3 mb-6">
            <input
              type="checkbox"
              id="remember-me"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded border-neutral-800 bg-neutral-950 text-neutral-100 accent-indigo-500 focus:ring-0 focus:ring-offset-0 cursor-pointer"
            />
            <label htmlFor="remember-me" className="text-xs text-neutral-400 select-none cursor-pointer hover:text-neutral-300">
              Remember me on this device
            </label>
          </div>

          <button
            type="submit"
            className="w-full py-4 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-semibold rounded-2xl transition-all duration-300 hover:opacity-95 shadow-lg shadow-indigo-500/15 hover:shadow-indigo-500/25 flex items-center justify-center space-x-2 cursor-pointer"
          >
            <ShieldCheck size={18} />
            <span>Verify & Enter</span>
          </button>
        </form>
      </motion.div>

      {/* Helpful Hint */}
      <div className="mt-8 flex items-center gap-1.5 text-neutral-500 text-xs bg-neutral-900/40 px-4 py-2 rounded-xl border border-neutral-850/30 backdrop-blur-sm">
        <HelpCircle size={14} className="text-amber-400" />
        <span>Default passcode is <strong className="text-amber-400">0753</strong>. Change it in app settings once logged in.</span>
      </div>
    </div>
  );
}
