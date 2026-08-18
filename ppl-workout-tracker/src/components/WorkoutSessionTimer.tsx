import React, { useState, useEffect } from 'react';
import { Play, Pause, Square, Clock, Trophy, RotateCcw, Activity } from 'lucide-react';
import { formatStopwatch, formatTimeOfDay, formatDuration } from '../utils/storage';

interface WorkoutSessionTimerProps {
  startedAt?: number;
  completedAt?: number;
  isLiveActive?: boolean;
  onStartSession: () => void;
  onPauseSession: () => void;
  onResumeSession: () => void;
  onResetSession: () => void;
  onFinishSession: () => void;
  setsCount: number;
}

export const WorkoutSessionTimer: React.FC<WorkoutSessionTimerProps> = ({
  startedAt,
  completedAt,
  isLiveActive,
  onStartSession,
  onPauseSession,
  onResumeSession,
  onResetSession,
  onFinishSession,
  setsCount,
}) => {
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  useEffect(() => {
    if (!startedAt) {
      setElapsedSeconds(0);
      return;
    }

    if (completedAt) {
      setElapsedSeconds(Math.max(0, Math.floor((completedAt - startedAt) / 1000)));
      return;
    }

    // Live counting
    const update = () => {
      const secs = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
      setElapsedSeconds(secs);
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [startedAt, completedAt, isLiveActive]);

  const isRunning = !!startedAt && !completedAt;

  return (
    <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3 md:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg shadow-black/20">
      {/* Left: Stopwatch Live Display */}
      <div className="flex items-center gap-3">
        <div className={`p-2.5 rounded-2xl border flex items-center justify-center transition-colors ${
          isRunning 
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
            : completedAt 
            ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' 
            : 'bg-zinc-800/80 border-zinc-700 text-zinc-400'
        }`}>
          <Clock className={`w-5 h-5 ${isRunning ? 'animate-spin-slow' : ''}`} />
        </div>

        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
              Session Stopwatch
            </span>
            {isRunning && (
              <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.2 rounded border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live
              </span>
            )}
            {completedAt && (
              <span className="text-[10px] font-bold text-blue-400 bg-blue-500/10 px-1.5 py-0.2 rounded border border-blue-500/20">
                Completed
              </span>
            )}
          </div>

          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="font-mono text-xl md:text-2xl font-black text-white tracking-wider">
              {formatStopwatch(elapsedSeconds)}
            </span>
            {startedAt && (
              <span className="text-xs text-zinc-500 font-mono">
                Started {formatTimeOfDay(startedAt)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right: Controls (Start / Pause / Finish / Reset) */}
      <div className="flex items-center gap-2 shrink-0">
        {!startedAt ? (
          <button
            type="button"
            onClick={onStartSession}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-zinc-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-md shadow-emerald-500/20 flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Start Workout</span>
          </button>
        ) : isRunning ? (
          <>
            <button
              type="button"
              onClick={onFinishSession}
              className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-zinc-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-md shadow-emerald-500/10 flex items-center gap-1.5"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Finish ({setsCount} sets)</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onResumeSession}
            className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Resume</span>
          </button>
        )}
      </div>
    </div>
  );
};
