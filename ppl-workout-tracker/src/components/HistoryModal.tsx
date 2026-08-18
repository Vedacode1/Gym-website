import React, { useState } from 'react';
import { X, Trophy, TrendingUp, Calendar, Dumbbell } from 'lucide-react';
import { ExerciseDefinition, DayWorkoutState } from '../types/workout';
import { getExerciseHistory, formatDateLabel, kgToLbs, estimate1RM } from '../utils/storage';
import { PPL_WORKOUT_PLAN } from '../data/plan';

interface HistoryModalProps {
  exercise: ExerciseDefinition | null;
  onClose: () => void;
  dailyLogs: Record<string, DayWorkoutState>;
  unit: 'kg' | 'lbs';
  onSelectExercise: (ex: ExerciseDefinition) => void;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({
  exercise,
  onClose,
  dailyLogs,
  unit,
  onSelectExercise,
}) => {
  const [selectedExercise, setSelectedExercise] = useState<ExerciseDefinition | null>(exercise);

  if (!selectedExercise) return null;

  // Flatten all exercises from plan for easy dropdown selection
  const allExercises = PPL_WORKOUT_PLAN.flatMap((day) => day.exercises);
  const historyPoints = getExerciseHistory(dailyLogs, selectedExercise.id);

  // Calculate stats
  let allTimeMaxKg = 0;
  let allTimeMax1RM = 0;
  let totalSetsLogged = 0;

  historyPoints.forEach((point) => {
    point.sets.forEach((set) => {
      if (!set.isWarmup) {
        totalSetsLogged++;
        if (set.weightKg > allTimeMaxKg) allTimeMaxKg = set.weightKg;
        const e1RM = estimate1RM(set.weightKg, set.reps);
        if (e1RM > allTimeMax1RM) allTimeMax1RM = e1RM;
      }
    });
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between gap-3 bg-zinc-900/90">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-2xl border border-emerald-500/20">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white leading-tight">Progressive Overload History</h3>
              <p className="text-xs text-zinc-400">Track strength and volume gains over time</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Exercise Selector & Quick Summary */}
        <div className="p-5 border-b border-zinc-800 space-y-4 bg-zinc-950/40">
          <div>
            <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">
              Select Exercise
            </label>
            <select
              value={selectedExercise.id}
              onChange={(e) => {
                const found = allExercises.find((ex) => ex.id === e.target.value);
                if (found) {
                  setSelectedExercise(found);
                  onSelectExercise(found);
                }
              }}
              className="w-full bg-zinc-900 border border-zinc-700 text-zinc-100 rounded-xl px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              {PPL_WORKOUT_PLAN.map((day) =>
                day.exercises.length > 0 ? (
                  <optgroup key={day.dayNumber} label={`Day ${day.dayNumber}: ${day.title}`}>
                    {day.exercises.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.name} ({ex.category})
                      </option>
                    ))}
                  </optgroup>
                ) : null
              )}
            </select>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-zinc-900 p-3 rounded-2xl border border-zinc-800">
              <div className="flex items-center gap-1 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                <Trophy className="w-3 h-3 text-amber-400" />
                <span>PR Weight</span>
              </div>
              <div className="text-base font-black text-white font-mono mt-1">
                {allTimeMaxKg > 0 ? `${unit === 'lbs' ? kgToLbs(allTimeMaxKg) : allTimeMaxKg} ${unit}` : '—'}
              </div>
            </div>

            <div className="bg-zinc-900 p-3 rounded-2xl border border-zinc-800">
              <div className="flex items-center gap-1 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                <TrendingUp className="w-3 h-3 text-emerald-400" />
                <span>Est 1RM</span>
              </div>
              <div className="text-base font-black text-white font-mono mt-1">
                {allTimeMax1RM > 0 ? `${unit === 'lbs' ? kgToLbs(allTimeMax1RM) : allTimeMax1RM} ${unit}` : '—'}
              </div>
            </div>

            <div className="bg-zinc-900 p-3 rounded-2xl border border-zinc-800">
              <div className="flex items-center gap-1 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                <Dumbbell className="w-3 h-3 text-indigo-400" />
                <span>Total Sets</span>
              </div>
              <div className="text-base font-black text-white font-mono mt-1">
                {totalSetsLogged}
              </div>
            </div>
          </div>
        </div>

        {/* Historical Sessions Log */}
        <div className="p-5 overflow-y-auto flex-1 space-y-3">
          {historyPoints.length === 0 ? (
            <div className="text-center py-10 space-y-2">
              <Dumbbell className="w-8 h-8 text-zinc-600 mx-auto" />
              <p className="text-sm font-semibold text-zinc-400">No session data logged yet for this lift.</p>
              <p className="text-xs text-zinc-500">Log sets in your daily workout to start tracking your progressive overload streak.</p>
            </div>
          ) : (
            [...historyPoints].reverse().map((point) => (
              <div
                key={point.date}
                className="p-4 bg-zinc-950/60 rounded-2xl border border-zinc-800/80 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                    <span className="text-xs font-bold text-zinc-200">{formatDateLabel(point.date)}</span>
                    <span className="text-[10px] font-semibold bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full">
                      Week {point.week}
                    </span>
                  </div>
                  <div className="text-xs font-mono font-bold text-emerald-400">
                    Top: {unit === 'lbs' ? kgToLbs(point.maxWeightKg) : point.maxWeightKg} {unit}
                  </div>
                </div>

                {/* Sets Breakdown */}
                <div className="flex flex-wrap gap-1.5">
                  {point.sets.map((s, idx) => (
                    <span
                      key={s.id || idx}
                      className={`text-xs px-2.5 py-1 rounded-lg font-mono font-medium ${
                        s.isWarmup
                          ? 'bg-zinc-900 text-zinc-500 border border-zinc-800'
                          : 'bg-zinc-800 text-zinc-200 border border-zinc-700'
                      }`}
                    >
                      {s.isWarmup ? 'WU: ' : `S${s.setNumber}: `}
                      <strong className="text-white">
                        {unit === 'lbs' ? kgToLbs(s.weightKg) : s.weightKg} {unit}
                      </strong>{' '}
                      × {s.reps}
                      {s.isAssisted && (
                        <span className="ml-1 text-[10px] text-amber-400 font-bold">🤝</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
