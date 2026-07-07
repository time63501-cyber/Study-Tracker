import { useState, useEffect } from 'react';
import { StudyEntry } from '../types';
import { getEntries } from '../lib/store';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend, LineChart, Line
} from 'recharts';
import { 
  Flame, BookOpen, Clock, CheckCircle2, TrendingUp, AlertTriangle, Brain, RefreshCw 
} from 'lucide-react';

interface AnalyticsDashboardProps {
  refreshTrigger: number;
}

export default function AnalyticsDashboard({ refreshTrigger }: AnalyticsDashboardProps) {
  const [entries, setEntries] = useState<StudyEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const data = await getEntries();
        setEntries(data);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [refreshTrigger]);

  // Calculations
  const totalSessions = entries.length;

  // Calculate Total Study Hours
  const calculateDurationInHours = (start: string, end: string): number => {
    if (!start || !end) return 1.5; // Default estimate if end_time not captured yet
    try {
      const [sh, sm, ss] = start.split(':').map(Number);
      const [eh, em, es] = end.split(':').map(Number);
      
      const startDate = new Date(2026, 0, 1, sh, sm, ss || 0);
      let endDate = new Date(2026, 0, 1, eh, em, es || 0);
      
      // Handle cross-midnight sessions
      if (endDate < startDate) {
        endDate = new Date(2026, 0, 2, eh, em, es || 0);
      }
      
      const diffMs = endDate.getTime() - startDate.getTime();
      return Math.round((diffMs / (1000 * 60 * 60)) * 10) / 10;
    } catch {
      return 1.5;
    }
  };

  const totalHours = entries.reduce((acc, entry) => {
    return acc + calculateDurationInHours(entry.start_time, entry.end_time);
  }, 0);

  const targetsAchieved = entries.filter(e => e.target_achieved === 'Yes').length;
  const targetRate = totalSessions > 0 ? Math.round((targetsAchieved / totalSessions) * 100) : 0;

  // Streak calculation
  const calculateStreak = (): number => {
    if (entries.length === 0) return 0;
    const uniqueDates = Array.from(new Set(entries.map(e => e.date))).sort();
    let streak = 0;
    const todayStr = new Date().toISOString().split('T')[0];
    
    // Check if they studied today or yesterday
    let checkDate = new Date();
    let checkDateStr = checkDate.toISOString().split('T')[0];
    
    if (!uniqueDates.includes(checkDateStr)) {
      checkDate.setDate(checkDate.getDate() - 1);
      checkDateStr = checkDate.toISOString().split('T')[0];
    }
    
    while (uniqueDates.includes(checkDateStr)) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
      checkDateStr = checkDate.toISOString().split('T')[0];
    }
    return streak;
  };

  const currentStreak = calculateStreak();

  // Chart 1: Study hours by Course
  const getCourseDistributionData = () => {
    const courses = { CA: 0, CFA: 0, Hobbies: 0, General: 0 };
    entries.forEach(e => {
      const hrs = calculateDurationInHours(e.start_time, e.end_time);
      if (e.course === 'CA') courses.CA += hrs;
      else if (e.course === 'CFA') courses.CFA += hrs;
      else if (e.course === 'Hobbies') courses.Hobbies += hrs;
      else courses.General += hrs;
    });

    return [
      { name: 'CA Studies', value: Math.round(courses.CA * 10) / 10, color: '#6366f1' },
      { name: 'CFA Exam', value: Math.round(courses.CFA * 10) / 10, color: '#f59e0b' },
      { name: 'Hobbies & Art', value: Math.round(courses.Hobbies * 10) / 10, color: '#06b6d4' },
    ].filter(item => item.value > 0);
  };

  const courseData = getCourseDistributionData();

  // Chart 2: Cause & Effect (Mood vs Target Achievement)
  const getMoodCorrelationData = () => {
    const moodMap: Record<string, { total: number; achieved: number }> = {};
    entries.forEach(e => {
      const m = e.mood || 'Focused';
      if (!moodMap[m]) moodMap[m] = { total: 0, achieved: 0 };
      moodMap[m].total++;
      if (e.target_achieved === 'Yes') {
        moodMap[m].achieved++;
      }
    });

    return Object.keys(moodMap).map(mood => {
      const successRate = Math.round((moodMap[mood].achieved / moodMap[mood].total) * 100);
      return {
        mood: mood,
        'Sessions Completed': moodMap[mood].total,
        'Success Rate (%)': successRate,
      };
    });
  };

  const moodData = getMoodCorrelationData();

  // Chart 3: Cause & Effect (Body status fatigue vs. Target Achievement)
  const getBodyStatusData = () => {
    const statusMap: Record<string, { total: number; achieved: number }> = {};
    entries.forEach(e => {
      const s = e.body_status || 'Energetic';
      if (!statusMap[s]) statusMap[s] = { total: 0, achieved: 0 };
      statusMap[s].total++;
      if (e.target_achieved === 'Yes') {
        statusMap[s].achieved++;
      }
    });

    return Object.keys(statusMap).map(status => {
      const successRate = Math.round((statusMap[status].achieved / statusMap[status].total) * 100);
      return {
        status: status,
        'Sessions Completed': statusMap[status].total,
        'Target Met (%)': successRate,
      };
    });
  };

  const bodyData = getBodyStatusData();

  // Chart 4: Focus Quality vs Distraction
  const getDistractionData = () => {
    const timingMap: Record<string, { total: number; distracted: number }> = {
      Morning: { total: 0, distracted: 0 },
      Afternoon: { total: 0, distracted: 0 },
      Evening: { total: 0, distracted: 0 },
      Night: { total: 0, distracted: 0 },
    };

    entries.forEach(e => {
      const t = e.day || 'Morning';
      if (timingMap[t]) {
        timingMap[t].total++;
        if (e.getting_other_thoughts !== 'No' || (e.environment_disturbance && e.environment_disturbance !== 'None')) {
          timingMap[t].distracted++;
        }
      }
    });

    return Object.keys(timingMap).map(timing => {
      const total = timingMap[timing].total;
      const rate = total > 0 ? Math.round((timingMap[timing].distracted / total) * 100) : 0;
      return {
        timing,
        'Focus Interrupted (%)': rate,
        'Total Sessions': total,
      };
    });
  };

  const distractionData = getDistractionData();

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <RefreshCw className="animate-spin text-neutral-500 w-8 h-8" />
        <p className="text-sm text-neutral-400 font-medium">Analyzing real-time correlation telemetry...</p>
      </div>
    );
  }

  return (
    <div id="analytics-dashboard" className="space-y-8 font-sans pb-12">
      
      {/* Real-time Telemetry Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Study Hours */}
        <div className="bg-neutral-900 border border-neutral-850 p-5 rounded-2xl relative overflow-hidden group hover:border-indigo-500/30 transition-all duration-300 shadow-[0_0_20px_rgba(99,102,241,0.01)]">
          <div className="absolute right-4 top-4 bg-indigo-950/40 border border-indigo-900/20 p-2 rounded-xl text-indigo-400">
            <Clock size={18} />
          </div>
          <span className="text-[10px] text-neutral-500 font-semibold uppercase tracking-wider block mb-1">Total Hours Studied</span>
          <div className="text-3xl font-bold tracking-tight text-indigo-400 font-mono">
            {Math.round(totalHours * 10) / 10}h
          </div>
          <p className="text-[10px] text-neutral-400 mt-2 flex items-center gap-1">
            <TrendingUp size={12} className="text-emerald-400 animate-pulse" />
            <span>Across all subject streams</span>
          </p>
        </div>

        {/* Sessions Completed */}
        <div className="bg-neutral-900 border border-neutral-850 p-5 rounded-2xl relative overflow-hidden group hover:border-purple-500/30 transition-all duration-300 shadow-[0_0_20px_rgba(168,85,247,0.01)]">
          <div className="absolute right-4 top-4 bg-purple-950/40 border border-purple-900/20 p-2 rounded-xl text-purple-400">
            <BookOpen size={18} />
          </div>
          <span className="text-[10px] text-neutral-500 font-semibold uppercase tracking-wider block mb-1">Sessions Completed</span>
          <div className="text-3xl font-bold tracking-tight text-purple-400 font-mono">
            {totalSessions}
          </div>
          <p className="text-[10px] text-neutral-400 mt-2">
            <span>24/7 logging telemetry active</span>
          </p>
        </div>

        {/* Target Success Rate */}
        <div className="bg-neutral-900 border border-neutral-850 p-5 rounded-2xl relative overflow-hidden group hover:border-emerald-500/30 transition-all duration-300 shadow-[0_0_20px_rgba(16,185,129,0.01)]">
          <div className="absolute right-4 top-4 bg-emerald-950/40 border border-emerald-900/20 p-2 rounded-xl text-emerald-400">
            <CheckCircle2 size={18} />
          </div>
          <span className="text-[10px] text-neutral-500 font-semibold uppercase tracking-wider block mb-1">Target Achievement Rate</span>
          <div className="text-3xl font-bold tracking-tight text-emerald-400 font-mono">
            {targetRate}%
          </div>
          <p className="text-[10px] text-neutral-400 mt-2 flex items-center gap-1">
            <span className={targetRate >= 75 ? 'text-emerald-400' : 'text-amber-500'}>
              {targetRate >= 75 ? '● Excellent focus quality' : '● Needs optimized conditions'}
            </span>
          </p>
        </div>

        {/* Streak Tracker */}
        <div className="bg-neutral-900 border border-neutral-850 p-5 rounded-2xl relative overflow-hidden group hover:border-amber-500/30 transition-all duration-300 shadow-[0_0_20px_rgba(245,158,11,0.01)]">
          <div className="absolute right-4 top-4 bg-amber-950/40 border border-amber-900/20 p-2 rounded-xl text-amber-500">
            <Flame size={18} className="animate-bounce" style={{ animationDuration: '3s' }} />
          </div>
          <span className="text-[10px] text-neutral-500 font-semibold uppercase tracking-wider block mb-1">Study Streak</span>
          <div className="text-3xl font-bold tracking-tight text-amber-400 font-mono">
            {currentStreak} {currentStreak === 1 ? 'Day' : 'Days'}
          </div>
          <p className="text-[10px] text-neutral-400 mt-2">
            <span>Consistently tracking progress</span>
          </p>
        </div>
      </div>

      {totalSessions === 0 ? (
        <div className="bg-neutral-900/50 border border-neutral-800 rounded-3xl p-16 text-center text-neutral-400">
          <AlertTriangle className="mx-auto w-10 h-10 text-neutral-600 mb-3" />
          <p className="text-sm font-semibold text-neutral-300">Dashboard telemetry empty</p>
          <p className="text-xs text-neutral-500 mt-1">Please log study sessions first to see real-time performance analytics.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Chart 1: Time Share Allocation */}
          <div className="bg-neutral-900 border border-neutral-850 p-6 rounded-3xl space-y-4">
            <div>
              <h3 className="text-sm font-bold text-neutral-200">Time Allocation Distribution</h3>
              <p className="text-xs text-neutral-500 mt-0.5">Total hours logged across CA, CFA, and Hobbies</p>
            </div>

            <div className="h-64 flex items-center justify-center">
              {courseData.length === 0 ? (
                <p className="text-xs italic text-neutral-500">No hours logged yet</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={courseData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {courseData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#171717', borderColor: '#262626', borderRadius: '12px', color: '#f5f5f5', fontSize: '12px' }}
                      formatter={(value: any) => [`${value} hours`, 'Study Duration']}
                    />
                    <Legend 
                      verticalAlign="bottom" 
                      height={36} 
                      iconType="circle"
                      formatter={(value: any, entry: any) => {
                        const payload = entry.payload;
                        return <span className="text-xs text-neutral-400 font-medium">{value} ({payload.value}h)</span>;
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Chart 2: Mood vs Target Achievement */}
          <div className="bg-neutral-900 border border-neutral-850 p-6 rounded-3xl space-y-4">
            <div>
              <h3 className="text-sm font-bold text-neutral-200">Emotional Cause & Effect</h3>
              <p className="text-xs text-neutral-500 mt-0.5">Correlation between your current mood & meeting study targets</p>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={moodData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1c1c1c" />
                  <XAxis dataKey="mood" stroke="#737373" fontSize={11} tickLine={false} />
                  <YAxis stroke="#737373" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#171717', borderColor: '#262626', borderRadius: '12px', color: '#f5f5f5', fontSize: '12px' }}
                  />
                  <Bar dataKey="Success Rate (%)" fill="#6366f1" radius={[6, 6, 0, 0]} barSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 3: Fatigue vs Target Achievement */}
          <div className="bg-neutral-900 border border-neutral-850 p-6 rounded-3xl space-y-4">
            <div>
              <h3 className="text-sm font-bold text-neutral-200">Physical Energy Impact</h3>
              <p className="text-xs text-neutral-500 mt-0.5">How bodily status (tiredness, hunger) affects target achievement rates</p>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bodyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1c1c1c" />
                  <XAxis dataKey="status" stroke="#737373" fontSize={11} tickLine={false} />
                  <YAxis stroke="#737373" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#171717', borderColor: '#262626', borderRadius: '12px', color: '#f5f5f5', fontSize: '12px' }}
                  />
                  <Bar dataKey="Target Met (%)" fill="#10b981" radius={[6, 6, 0, 0]} barSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 4: Focus Interruption Rate by Timing */}
          <div className="bg-neutral-900 border border-neutral-850 p-6 rounded-3xl space-y-4">
            <div>
              <h3 className="text-sm font-bold text-neutral-200">Disturbance Frequency by Timing</h3>
              <p className="text-xs text-neutral-500 mt-0.5">Rate of mental/environmental interruptions during morning vs night</p>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={distractionData} margin={{ top: 15, right: 15, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1c1c1c" />
                  <XAxis dataKey="timing" stroke="#737373" fontSize={11} tickLine={false} />
                  <YAxis stroke="#737373" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#171717', borderColor: '#262626', borderRadius: '12px', color: '#f5f5f5', fontSize: '12px' }}
                  />
                  <Line type="monotone" dataKey="Focus Interrupted (%)" stroke="#f59e0b" strokeWidth={3} activeDot={{ r: 6 }} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      )}

      {/* Cause & Effect Explainer Panel */}
      <div className="bg-neutral-900 border border-neutral-850 rounded-3xl p-6 flex flex-col md:flex-row items-center gap-4 hover:border-indigo-500/20 transition-all duration-300">
        <div className="p-3 bg-neutral-950 border border-neutral-850 rounded-2xl text-indigo-400">
          <Brain size={24} className="animate-pulse" />
        </div>
        <div>
          <h4 className="text-sm font-bold text-neutral-200">Analytical Research Methodology</h4>
          <p className="text-xs text-neutral-400 mt-1 max-w-2xl leading-relaxed">
            By collecting concurrent physiological (fatigue, hunger), emotional (mood), and cognitive variables (distractions, brain function) during each session, this telemetry engine correlates which environment produces optimal study performance for CA and CFA exams.
          </p>
        </div>
      </div>

    </div>
  );
}
