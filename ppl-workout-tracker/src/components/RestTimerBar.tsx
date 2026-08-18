import React, { useEffect, useState, useRef } from 'react';
import { Play, Pause, X, Plus, Minus, Volume2, VolumeX, Maximize2, Minimize2, Bell } from 'lucide-react';
import { soundManager } from '../utils/audio';

interface RestTimerState {
  isActive: boolean;
  isPaused: boolean;
  totalSeconds: number;
  remainingSeconds: number;
  exerciseName: string;
  exerciseId: string;
  startTime: number;
}

interface RestTimerBarProps {
  timer: RestTimerState;
  onUpdateTimer: (updated: Partial<RestTimerState>) => void;
  onCancelTimer: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  vibrationEnabled: boolean;
}

export const RestTimerBar: React.FC<RestTimerBarProps> = ({
  timer,
  onUpdateTimer,
  onCancelTimer,
  soundEnabled,
  onToggleSound,
  vibrationEnabled,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isFinishedAlert, setIsFinishedAlert] = useState(false);
  const lastTickSecond = useRef<number | null>(null);

  useEffect(() => {
    if (!timer.isActive || timer.isPaused) return;

    const interval = setInterval(() => {
      const remaining = timer.remainingSeconds - 1;

      if (remaining <= 3 && remaining > 0 && lastTickSecond.current !== remaining) {
        lastTickSecond.current = remaining;
        soundManager.playWarningTick(soundEnabled);
      }

      if (remaining <= 0) {
        clearInterval(interval);
        onUpdateTimer({ remainingSeconds: 0, isActive: false, isPaused: false });
        setIsFinishedAlert(true);
        soundManager.playTimerCompleteSound(soundEnabled);
        soundManager.vibrate([200, 100, 200, 100, 400], vibrationEnabled);
      } else {
        onUpdateTimer({ remainingSeconds: remaining });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [timer.isActive, timer.isPaused, timer.remainingSeconds, soundEnabled, vibrationEnabled, onUpdateTimer]);

  const addTime = (seconds: number) => {
    const newTotal = Math.max(10, timer.totalSeconds + (seconds > 0 ? seconds : 0));
    const newRemaining = Math.max(1, timer.remainingSeconds + seconds);
    onUpdateTimer({
      totalSeconds: newTotal,
      remainingSeconds: newRemaining,
      isActive: true,
    });
  };

  const togglePause = () => {
    onUpdateTimer({ isPaused: !timer.isPaused });
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const progressPercent =
    timer.totalSeconds > 0
      ? Math.max(0, Math.min(100, ((timer.totalSeconds - timer.remainingSeconds) / timer.totalSeconds) * 100))
      : 0;

  // Handle Finished Banner
  if (isFinishedAlert) {
    return (
      <aside aria-label="Rest timer complete notification" className="fixed bottom-4 left-4 right-4 md:left-auto md:right-8 md:bottom-8 z-50 max-w-md w-auto">
        <div className="bg-emerald-500 text-zinc-950 p-4 rounded-2xl shadow-2xl border border-emerald-400 flex items-center justify-between gap-4 animate-bounce">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-zinc-950 text-emerald-400 rounded-xl">
              <Bell className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="text-xs uppercase font-extrabold tracking-wider text-emerald-950">Rest Complete</div>
              <div className="text-base font-black truncate max-w-[200px]">Next: {timer.exerciseName}</div>
            </div>
          </div>
          <button
            onClick={() => {
              setIsFinishedAlert(false);
              onCancelTimer();
            }}
            className="px-4 py-2 bg-zinc-950 text-emerald-400 font-bold rounded-xl text-sm hover:bg-zinc-900 transition-colors shadow-sm whitespace-nowrap shrink-0"
          >
            Start Set
          </button>
        </div>
      </aside>
    );
  }

  if (!timer.isActive && timer.remainingSeconds <= 0) return null;

  return (
    <aside aria-label="Rest timer" className="fixed bottom-0 left-0 right-0 z-50 pointer-events-none p-3 md:p-6 flex justify-center">
      <div
        className={`pointer-events-auto w-full max-w-lg transition-all duration-300 ${
          isExpanded ? 'bg-zinc-900/98 backdrop-blur-xl border border-zinc-700 p-6 rounded-3xl shadow-2xl' : 'bg-zinc-900 border border-zinc-800 shadow-2xl rounded-2xl p-3 md:p-4'
        }`}
      >
        {/* Expanded View */}
        {isExpanded ? (
          <div className="flex flex-col items-center text-center space-y-5">
            <div className="w-full flex items-center justify-between text-zinc-400">
              <span className="text-xs uppercase tracking-widest font-semibold text-emerald-400">Resting</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={onToggleSound}
                  className="p-2 text-zinc-400 hover:text-zinc-200 rounded-lg hover:bg-zinc-800 transition-colors"
                  title={soundEnabled ? 'Mute' : 'Unmute'}
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-zinc-600" />}
                </button>
                <button
                  onClick={() => setIsExpanded(false)}
                  className="p-2 text-zinc-400 hover:text-zinc-200 rounded-lg hover:bg-zinc-800 transition-colors"
                  title="Minimize"
                >
                  <Minimize2 className="w-4 h-4" />
                </button>
                <button
                  onClick={onCancelTimer}
                  className="p-2 text-zinc-400 hover:text-rose-400 rounded-lg hover:bg-zinc-800 transition-colors"
                  title="Close timer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="text-lg font-bold text-zinc-100 truncate max-w-xs">{timer.exerciseName}</div>

            {/* Circular Progress Ring */}
            <div className="relative w-44 h-44 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  className="stroke-zinc-800"
                  strokeWidth="7"
                  fill="transparent"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  className="stroke-emerald-400 transition-all duration-300"
                  strokeWidth="7"
                  strokeDasharray={264}
                  strokeDashoffset={264 - (264 * progressPercent) / 100}
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-4xl font-black tracking-tight text-white font-mono">
                  {formatTime(timer.remainingSeconds)}
                </span>
                <span className="text-xs text-zinc-400 mt-1">
                  {timer.isPaused ? 'PAUSED' : 'REMAINING'}
                </span>
              </div>
            </div>

            {/* Quick Adjustment Steppers */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => addTime(-15)}
                className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold text-xs rounded-xl flex items-center gap-1 transition-colors"
              >
                <Minus className="w-3 h-3" /> 15s
              </button>
              <button
                onClick={togglePause}
                className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm rounded-xl flex items-center gap-2 transition-transform active:scale-95 shadow-md shadow-emerald-500/20"
              >
                {timer.isPaused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4 fill-current" />}
                {timer.isPaused ? 'Resume' : 'Pause'}
              </button>
              <button
                onClick={() => addTime(30)}
                className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold text-xs rounded-xl flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3 h-3" /> 30s
              </button>
            </div>

            <button
              onClick={onCancelTimer}
              className="text-xs text-zinc-500 hover:text-zinc-300 underline font-medium pt-1"
            >
              Skip Rest / Next Set
            </button>
          </div>
        ) : (
          /* Compact Sticky Bar */
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {/* Tiny timer indicator */}
                <div className="w-10 h-10 rounded-xl bg-zinc-800/80 border border-zinc-700/60 flex items-center justify-center shrink-0">
                  <span className="text-emerald-400 font-mono font-bold text-sm">
                    {formatTime(timer.remainingSeconds)}
                  </span>
                </div>
                <div className="min-w-0 flex flex-col">
                  <span className="text-[10px] uppercase font-bold text-emerald-400/90 tracking-wider">
                    {timer.isPaused ? 'Rest Paused' : 'Resting'}
                  </span>
                  <span className="text-sm font-semibold text-zinc-100 truncate">{timer.exerciseName}</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => addTime(30)}
                  className="px-2.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-zinc-200 rounded-lg text-xs font-bold transition-colors whitespace-nowrap"
                  title="Add 30 seconds"
                >
                  +30s
                </button>
                <button
                  onClick={togglePause}
                  className="p-2 bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-zinc-200 rounded-lg transition-colors"
                  title={timer.isPaused ? 'Resume' : 'Pause'}
                >
                  {timer.isPaused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4 fill-current" />}
                </button>
                <button
                  onClick={() => setIsExpanded(true)}
                  className="p-2 text-zinc-400 hover:text-zinc-200 rounded-lg hover:bg-zinc-800 transition-colors"
                  title="Expand"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
                <button
                  onClick={onCancelTimer}
                  className="p-2 text-zinc-400 hover:text-rose-400 rounded-lg hover:bg-zinc-800 transition-colors"
                  title="Skip rest"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Linear Progress Bar */}
            <div className="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-emerald-400 h-full rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
