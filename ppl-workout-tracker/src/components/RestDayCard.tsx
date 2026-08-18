import React, { useState } from 'react';
import { Moon, Droplets, Utensils, Activity, Sparkles, CheckCircle2, ArrowRight, HeartPulse } from 'lucide-react';
import { PPL_WORKOUT_PLAN } from '../data/plan';

interface RestDayCardProps {
  onSelectDay: (dayNumber: number) => void;
}

export const RestDayCard: React.FC<RestDayCardProps> = ({ onSelectDay }) => {
  const [completedHabits, setCompletedHabits] = useState<string[]>([]);

  const recoveryChecklist = [
    { id: 'sleep', title: '8+ Hours Quality Sleep', desc: 'Maximizes growth hormone release & muscle repair', icon: Moon },
    { id: 'hydration', title: '3–4 Liters Water + Electrolytes', desc: 'Restores intracellular fluid and cellular volume', icon: Droplets },
    { id: 'protein', title: 'Target Protein (1.8–2.2g / kg)', desc: 'Sustains 24-48h muscle protein synthesis window', icon: Utensils },
    { id: 'mobility', title: '15–20m Light Walk & Mobility', desc: 'Flushes metabolic waste without CNS fatigue', icon: Activity },
  ];

  const toggleHabit = (id: string) => {
    setCompletedHabits((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const nextWorkout = PPL_WORKOUT_PLAN[0]; // Day 1 - Push A

  return (
    <div className="space-y-6">
      {/* Recovery Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-zinc-900 border border-zinc-800 p-6 md:p-8">
        <div className="relative z-10 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 text-teal-400 border border-teal-500/20 text-xs font-bold uppercase tracking-wider mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            Active Recovery & Growth
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Rest, Rebuild & Adapt
          </h2>
          <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
            Muscles grow during recovery, not in the gym. Today is designed to restore glycogen stores, heal micro-tears in connective tissue, and reset your Central Nervous System (CNS) for maximum power output on Day 1.
          </p>
        </div>

        {/* Vital stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6 pt-6 border-t border-zinc-800/80">
          <div className="bg-zinc-950/60 p-3.5 rounded-2xl border border-zinc-800/60">
            <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Target Sleep</div>
            <div className="text-xl font-black text-white font-mono mt-0.5">8.5 hrs</div>
            <div className="text-[11px] text-teal-400 mt-0.5">Deep REM recovery</div>
          </div>
          <div className="bg-zinc-950/60 p-3.5 rounded-2xl border border-zinc-800/60">
            <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Hydration</div>
            <div className="text-xl font-black text-white font-mono mt-0.5">3.5 L</div>
            <div className="text-[11px] text-teal-400 mt-0.5">+ Pinch of pink salt</div>
          </div>
          <div className="col-span-2 sm:col-span-1 bg-zinc-950/60 p-3.5 rounded-2xl border border-zinc-800/60">
            <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">CNS Status</div>
            <div className="text-xl font-black text-white font-mono mt-0.5">Resetting</div>
            <div className="text-[11px] text-teal-400 mt-0.5">Prime for Day 1</div>
          </div>
        </div>
      </div>

      {/* Recovery Protocol Checklist */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HeartPulse className="w-5 h-5 text-teal-400" />
            <h3 className="text-base font-bold text-zinc-100">Recovery Protocols</h3>
          </div>
          <span className="text-xs font-mono font-bold text-zinc-400">
            {completedHabits.length}/{recoveryChecklist.length} Checked
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {recoveryChecklist.map((habit) => {
            const isDone = completedHabits.includes(habit.id);
            const Icon = habit.icon;
            return (
              <div
                key={habit.id}
                onClick={() => toggleHabit(habit.id)}
                className={`flex items-start gap-3.5 p-4 rounded-2xl border cursor-pointer transition-all duration-200 ${
                  isDone
                    ? 'bg-teal-950/20 border-teal-500/30 text-zinc-300'
                    : 'bg-zinc-950/50 border-zinc-800/80 hover:border-zinc-700 text-zinc-300'
                }`}
              >
                <div
                  className={`p-2.5 rounded-xl shrink-0 mt-0.5 ${
                    isDone ? 'bg-teal-500/20 text-teal-300' : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-sm font-bold ${isDone ? 'line-through text-zinc-400' : 'text-zinc-100'}`}>
                      {habit.title}
                    </span>
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 transition-colors ${
                        isDone ? 'text-teal-400' : 'text-zinc-700'
                      }`}
                    />
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">{habit.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Preview Tomorrow's Workout */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="space-y-1 text-center md:text-left">
          <span className="text-xs uppercase font-bold tracking-wider text-emerald-400">Next Up (Day 1)</span>
          <h4 className="text-lg font-bold text-white">{nextWorkout.title} — {nextWorkout.subtitle}</h4>
          <p className="text-xs text-zinc-400">
            Primary focus: Flat Barbell Bench Press, Incline DB Bench, Pec Deck Fly.
          </p>
        </div>
        <button
          onClick={() => onSelectDay(1)}
          className="px-5 py-3 bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-white text-xs font-bold uppercase tracking-wider rounded-xl flex items-center gap-2 transition-colors shrink-0"
        >
          <span>Preview Day 1</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
