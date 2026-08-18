import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, CheckCircle2, Flame, Clock, Dumbbell, X, Share2, Copy, Check, Users } from 'lucide-react';
import { WorkoutDayPlan, DayWorkoutState } from '../types/workout';
import { calculateWorkoutMetrics, kgToLbs, formatDateLabel, formatTimeOfDay, formatDuration } from '../utils/storage';

interface WorkoutSummaryModalProps {
  workoutPlan: WorkoutDayPlan;
  workoutState: DayWorkoutState;
  unit: 'kg' | 'lbs';
  onClose: () => void;
  onSaveNotes: (notes: string) => void;
}

export const WorkoutSummaryModal: React.FC<WorkoutSummaryModalProps> = ({
  workoutPlan,
  workoutState,
  unit,
  onClose,
  onSaveNotes,
}) => {
  const [sessionNotes, setSessionNotes] = useState(workoutState.notes || '');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // Launch celebratory confetti fireworks
    const duration = 2.5 * 1000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.7 },
        colors: ['#10b981', '#f59e0b', '#3b82f6', '#ec4899'],
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.7 },
        colors: ['#10b981', '#f59e0b', '#3b82f6', '#ec4899'],
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };
    frame();
  }, []);

  const metrics = calculateWorkoutMetrics(workoutState.sets);
  
  // Calculate completed exercises count
  const completedExercisesCount = workoutPlan.exercises.filter((ex) => {
    const sets = workoutState.sets.filter((s) => s.exerciseId === ex.id && !s.isWarmup);
    return sets.length >= ex.workSetsCount;
  }).length;

  const sessionEndTime = workoutState.completedAt || Date.now();
  const sessionStartTime = workoutState.startedAt || sessionEndTime - 2700000; // 45m default fallback
  const totalDurationSeconds = Math.max(0, Math.floor((sessionEndTime - sessionStartTime) / 1000));
  const durationMinutes = Math.max(1, Math.round(totalDurationSeconds / 60));

  const handleCopySummary = () => {
    const text = `🏋️ PPL Workout Tracker — Day ${workoutPlan.dayNumber}: ${workoutPlan.title}
📅 Date: ${formatDateLabel(workoutState.date)} (${formatTimeOfDay(sessionStartTime)} – ${formatTimeOfDay(sessionEndTime)})
⚡ Total Volume: ${unit === 'lbs' ? kgToLbs(metrics.totalVolumeKg) : Math.round(metrics.totalVolumeKg)} ${unit}
🔥 Working Sets: ${metrics.workingSetsCount} ${metrics.assistedSetsCount > 0 ? `(${metrics.assistedSetsCount} assisted)` : ''}
⏱️ Session Duration: ${formatDuration(totalDurationSeconds)}
✅ Exercises Completed: ${completedExercisesCount}/${workoutPlan.exercises.length}
${sessionNotes ? `📝 Notes: ${sessionNotes}` : ''}`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDone = () => {
    onSaveNotes(sessionNotes);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Top Celebration Header */}
        <div className="p-6 text-center space-y-2 border-b border-zinc-800 bg-zinc-950/40 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="w-14 h-14 bg-emerald-500/10 text-emerald-400 rounded-3xl border border-emerald-500/20 flex items-center justify-center mx-auto mb-3 shadow-lg shadow-emerald-500/10">
            <Trophy className="w-7 h-7 animate-bounce" />
          </div>

          <span className="text-xs uppercase font-extrabold tracking-widest text-emerald-400">
            Workout Completed
          </span>
          <h3 className="text-2xl font-black text-white">
            Day {workoutPlan.dayNumber}: {workoutPlan.title}
          </h3>
          <p className="text-xs text-zinc-400">{workoutPlan.subtitle}</p>
        </div>

        {/* Stats Grid */}
        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-zinc-950/60 p-3 rounded-2xl border border-zinc-800 text-center">
              <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Total Volume</div>
              <div className="text-base font-black text-white font-mono mt-1">
                {unit === 'lbs' ? kgToLbs(metrics.totalVolumeKg) : Math.round(metrics.totalVolumeKg)}
              </div>
              <div className="text-[10px] text-emerald-400 font-bold uppercase">{unit}</div>
            </div>

            <div className="bg-zinc-950/60 p-3 rounded-2xl border border-zinc-800 text-center">
              <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Working Sets</div>
              <div className="text-base font-black text-white font-mono mt-1">
                {metrics.workingSetsCount}
              </div>
              <div className="text-[10px] text-zinc-400">Sets</div>
            </div>

            <div className="bg-zinc-950/60 p-3 rounded-2xl border border-zinc-800 text-center">
              <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Total Reps</div>
              <div className="text-base font-black text-white font-mono mt-1">
                {metrics.totalReps}
              </div>
              <div className="text-[10px] text-zinc-400">Reps</div>
            </div>

            <div className="bg-zinc-950/60 p-3 rounded-2xl border border-zinc-800 text-center">
              <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Session Time</div>
              <div className="text-base font-black text-white font-mono mt-1">
                {formatDuration(totalDurationSeconds)}
              </div>
              <div className="text-[10px] text-zinc-500 font-mono">
                {formatTimeOfDay(sessionStartTime)} – {formatTimeOfDay(sessionEndTime)}
              </div>
            </div>
          </div>

          {/* Exercises Completion Progress */}
          <div className="p-3.5 bg-zinc-950/40 rounded-2xl border border-zinc-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <div>
                <div className="text-xs font-bold text-zinc-200">Exercise Completion</div>
                <div className="text-[11px] text-zinc-400">
                  {completedExercisesCount} of {workoutPlan.exercises.length} planned exercises finished
                </div>
              </div>
            </div>
            <div className="text-sm font-mono font-bold text-emerald-400">
              {Math.round((completedExercisesCount / (workoutPlan.exercises.length || 1)) * 100)}%
            </div>
          </div>

          {/* Session Notes */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
              Workout Notes & Reflection (Optional)
            </label>
            <textarea
              rows={2}
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              placeholder="e.g. Great chest pump, added 2.5kg to Bench Press, felt strong on Pec Deck..."
              className="w-full bg-zinc-950/70 border border-zinc-800 rounded-xl p-3 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500 transition-colors placeholder:text-zinc-600 resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={handleCopySummary}
              className="flex-1 py-3 bg-zinc-800 hover:bg-zinc-700 active:scale-98 text-zinc-200 text-xs font-bold uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition-all"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied!' : 'Copy Summary'}</span>
            </button>
            <button
              onClick={handleDone}
              className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-400 active:scale-98 text-zinc-950 text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-emerald-500/20"
            >
              Save & Finish
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
