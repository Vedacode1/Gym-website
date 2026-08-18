import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Dumbbell, 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Trophy, 
  Settings, 
  Flame, 
  Layers, 
  TrendingUp, 
  Clock, 
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Plus
} from 'lucide-react';
import { 
  ExerciseDefinition, 
  LoggedSet, 
  StoredAppData, 
  DayWorkoutState 
} from './types/workout';
import { PPL_WORKOUT_PLAN } from './data/plan';
import { 
  getInitialStorage, 
  saveStorage, 
  getTodayDateString, 
  formatDateLabel, 
  calculateWorkoutMetrics, 
  kgToLbs 
} from './utils/storage';
import { soundManager } from './utils/audio';
import { Header } from './components/Header';
import { ExerciseCard } from './components/ExerciseCard';
import { RestTimerBar } from './components/RestTimerBar';
import { RestDayCard } from './components/RestDayCard';
import { HistoryModal } from './components/HistoryModal';
import { PlateCalculatorModal } from './components/PlateCalculatorModal';
import { WorkoutSummaryModal } from './components/WorkoutSummaryModal';
import { SettingsModal } from './components/SettingsModal';
import { WorkoutCalendarModal } from './components/WorkoutCalendarModal';
import { AddExerciseModal } from './components/AddExerciseModal';
import { WorkoutSessionTimer } from './components/WorkoutSessionTimer';

export default function App() {
  const [appData, setAppData] = useState<StoredAppData>(getInitialStorage);
  const [selectedDayNumber, setSelectedDayNumber] = useState<number>(1);
  const [activeDate, setActiveDate] = useState<string>(() => appData.activeSessionDate || getTodayDateString());

  // Rest Timer State
  const [timerState, setTimerState] = useState<{
    isActive: boolean;
    isPaused: boolean;
    totalSeconds: number;
    remainingSeconds: number;
    exerciseName: string;
    exerciseId: string;
    startTime: number;
  }>({
    isActive: false,
    isPaused: false,
    totalSeconds: 0,
    remainingSeconds: 0,
    exerciseName: '',
    exerciseId: '',
    startTime: 0,
  });

  // Modals state
  const [historyModalExercise, setHistoryModalExercise] = useState<ExerciseDefinition | null>(null);
  const [isPlateCalcOpen, setIsPlateCalcOpen] = useState(false);
  const [plateCalcInitialWeight, setPlateCalcInitialWeight] = useState(60);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isAddExerciseOpen, setIsAddExerciseOpen] = useState(false);

  // Sync storage on data changes
  useEffect(() => {
    saveStorage(appData);
  }, [appData]);

  // Current selected day's workout plan
  const currentPlan = useMemo(() => {
    return PPL_WORKOUT_PLAN.find((p) => p.dayNumber === selectedDayNumber) || PPL_WORKOUT_PLAN[0];
  }, [selectedDayNumber]);

  // Combined exercises (built-in plan + custom user added exercises)
  const combinedExercises = useMemo(() => {
    const customList = appData.customExercises?.[selectedDayNumber] || [];
    return [...currentPlan.exercises, ...customList];
  }, [currentPlan.exercises, appData.customExercises, selectedDayNumber]);

  // Current session state for the active date
  const currentSession: DayWorkoutState = useMemo(() => {
    return (
      appData.dailyLogs[activeDate] || {
        date: activeDate,
        dayNumber: selectedDayNumber,
        weekNumber: appData.currentWeek || 1,
        startedAt: undefined,
        completedAt: undefined,
        isLiveActive: false,
        exerciseTimings: {},
        sets: [],
      }
    );
  }, [appData.dailyLogs, activeDate, selectedDayNumber, appData.currentWeek]);

  // When active session date changes, sync dayNumber if already stored
  useEffect(() => {
    if (appData.dailyLogs[activeDate]?.dayNumber) {
      setSelectedDayNumber(appData.dailyLogs[activeDate].dayNumber);
    }
  }, [activeDate, appData.dailyLogs]);

  // Workout Session Timer Actions
  const handleStartSession = () => {
    const now = Date.now();
    setAppData((prev) => {
      const existing = prev.dailyLogs[activeDate] || {
        date: activeDate,
        dayNumber: selectedDayNumber,
        weekNumber: prev.currentWeek || 1,
        sets: [],
      };
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [activeDate]: {
            ...existing,
            startedAt: existing.startedAt || now,
            completedAt: undefined,
            isLiveActive: true,
          },
        },
      };
    });
  };

  const handleFinishSession = () => {
    const now = Date.now();
    setAppData((prev) => {
      const existing = prev.dailyLogs[activeDate];
      if (!existing) return prev;
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [activeDate]: {
            ...existing,
            startedAt: existing.startedAt || now - 60000,
            completedAt: now,
            isLiveActive: false,
          },
        },
      };
    });
    setIsSummaryOpen(true);
  };

  const handleResumeSession = () => {
    setAppData((prev) => {
      const existing = prev.dailyLogs[activeDate];
      if (!existing) return prev;
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [activeDate]: {
            ...existing,
            completedAt: undefined,
            isLiveActive: true,
          },
        },
      };
    });
  };

  const handleResetSession = () => {
    setAppData((prev) => {
      const existing = prev.dailyLogs[activeDate];
      if (!existing) return prev;
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [activeDate]: {
            ...existing,
            startedAt: undefined,
            completedAt: undefined,
            isLiveActive: false,
          },
        },
      };
    });
  };

  // Auto-Start Rest Timer when a set is completed or updated & Record exact timing
  const handleCompleteSet = (
    exerciseId: string,
    weightKg: number,
    reps: number,
    isWarmup: boolean,
    isAssisted: boolean = false,
    existingSetId?: string
  ) => {
    const now = Date.now();
    const exercise = combinedExercises.find((e) => e.id === exerciseId);
    const restSecs = exercise ? exercise.restSeconds : 90;

    setAppData((prev) => {
      const existingSession = prev.dailyLogs[activeDate] || {
        date: activeDate,
        dayNumber: selectedDayNumber,
        weekNumber: prev.currentWeek || 1,
        startedAt: now,
        exerciseTimings: {},
        sets: [],
      };

      let updatedSets: LoggedSet[];

      if (existingSetId) {
        // Updating an already existing set
        updatedSets = existingSession.sets.map((s) =>
          s.id === existingSetId
            ? { ...s, weightKg, reps, isWarmup, isAssisted }
            : s
        );
      } else {
        // Completing a new set!
        const existingSets = existingSession.sets.filter((s) => s.exerciseId === exerciseId);
        const newSet: LoggedSet = {
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
          exerciseId,
          setNumber: isWarmup
            ? existingSets.filter((s) => s.isWarmup).length + 1
            : existingSets.filter((s) => !s.isWarmup).length + 1,
          isWarmup,
          isAssisted,
          weightKg,
          reps,
          startedAt: now - 45000,
          completedAt: now,
          timestamp: now,
        };
        updatedSets = [...existingSession.sets, newSet];

        // Play set logged sound
        soundManager.playSetLoggedSound(prev.soundEnabled);

        // AUTO-START REST TIMER immediately!
        setTimerState({
          isActive: true,
          isPaused: false,
          totalSeconds: restSecs,
          remainingSeconds: restSecs,
          exerciseName: exercise ? exercise.name : 'Exercise',
          exerciseId,
          startTime: now,
        });
      }

      // Exercise Timing computation
      const existingTimings = existingSession.exerciseTimings || {};
      const currentExTiming = existingTimings[exerciseId] || { startedAt: now };
      
      const workingSetsLogged = updatedSets.filter(
        (s) => s.exerciseId === exerciseId && !s.isWarmup
      );
      const isExerciseFinished = exercise && workingSetsLogged.length >= exercise.workSetsCount;

      const updatedTimings = {
        ...existingTimings,
        [exerciseId]: {
          startedAt: currentExTiming.startedAt || now,
          completedAt: isExerciseFinished ? now : currentExTiming.completedAt,
          durationSeconds: isExerciseFinished
            ? Math.max(1, Math.floor((now - (currentExTiming.startedAt || now)) / 1000))
            : currentExTiming.durationSeconds,
        },
      };

      return {
        ...prev,
        activeSessionDate: activeDate,
        dailyLogs: {
          ...prev.dailyLogs,
          [activeDate]: {
            ...existingSession,
            startedAt: existingSession.startedAt || now,
            dayNumber: selectedDayNumber,
            exerciseTimings: updatedTimings,
            sets: updatedSets,
          },
        },
      };
    });
  };

  const handleUncompleteSet = (setId: string) => {
    setAppData((prev) => {
      const existingSession = prev.dailyLogs[activeDate];
      if (!existingSession) return prev;

      const updatedSets = existingSession.sets.filter((s) => s.id !== setId);
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [activeDate]: {
            ...existingSession,
            sets: updatedSets,
          },
        },
      };
    });
  };

  const handleDeleteSet = (setId: string) => {
    handleUncompleteSet(setId);
  };

  // Custom exercises handlers
  const handleAddCustomExercise = (dayNum: number, exercise: ExerciseDefinition) => {
    setAppData((prev) => {
      const existingForDay = prev.customExercises?.[dayNum] || [];
      return {
        ...prev,
        customExercises: {
          ...prev.customExercises,
          [dayNum]: [...existingForDay, exercise],
        },
      };
    });
  };

  const handleDeleteCustomExercise = (exerciseId: string) => {
    setAppData((prev) => {
      const nextCustom: Record<number, ExerciseDefinition[]> = {};
      const entries = Object.entries(prev.customExercises || {}) as [string, ExerciseDefinition[]][];
      entries.forEach(([dayStr, list]) => {
        const dNum = parseInt(dayStr, 10);
        if (Array.isArray(list)) {
          nextCustom[dNum] = list.filter((e) => e.id !== exerciseId);
        }
      });
      return {
        ...prev,
        customExercises: nextCustom,
      };
    });
  };

  // Calendar past workout updating & deleting
  const handleUpdateDaySession = (date: string, updatedSession: DayWorkoutState) => {
    setAppData((prev) => ({
      ...prev,
      dailyLogs: {
        ...prev.dailyLogs,
        [date]: updatedSession,
      },
    }));
  };

  const handleDeleteDaySession = (date: string) => {
    setAppData((prev) => {
      const nextLogs = { ...prev.dailyLogs };
      delete nextLogs[date];
      return {
        ...prev,
        dailyLogs: nextLogs,
      };
    });
  };

  const handleUpdateTimer = useCallback((updated: Partial<typeof timerState>) => {
    setTimerState((prev) => ({ ...prev, ...updated }));
  }, []);

  const handleCancelTimer = useCallback(() => {
    setTimerState((prev) => ({
      ...prev,
      isActive: false,
      isPaused: false,
      remainingSeconds: 0,
    }));
  }, []);

  const handleToggleUnit = () => {
    setAppData((prev) => ({
      ...prev,
      unit: prev.unit === 'kg' ? 'lbs' : 'kg',
    }));
  };

  const handleDateShift = (deltaDays: number) => {
    const [y, m, d] = activeDate.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() + deltaDays);
    const nextY = date.getFullYear();
    const nextM = String(date.getMonth() + 1).padStart(2, '0');
    const nextD = String(date.getDate()).padStart(2, '0');
    setActiveDate(`${nextY}-${nextM}-${nextD}`);
  };

  const handleJumpToToday = () => {
    setActiveDate(getTodayDateString());
  };

  const handleSaveSessionNotes = (notes: string) => {
    setAppData((prev) => {
      const existing = prev.dailyLogs[activeDate];
      if (!existing) return prev;
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [activeDate]: {
            ...existing,
            notes,
            completedAt: existing.completedAt || Date.now(),
          },
        },
      };
    });
  };

  // Workout progress math
  const metrics = calculateWorkoutMetrics(currentSession.sets);
  const completedExercisesCount = combinedExercises.filter((ex) => {
    const sets = currentSession.sets.filter((s) => s.exerciseId === ex.id && !s.isWarmup);
    return sets.length >= ex.workSetsCount;
  }).length;

  const totalExercisesCount = combinedExercises.length;
  const progressPercent =
    totalExercisesCount > 0 ? Math.round((completedExercisesCount / totalExercisesCount) * 100) : 0;

  const isToday = activeDate === getTodayDateString();

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans pb-32">
      {/* 1. Header with Top Bar Contract */}
      <Header
        selectedDayNumber={selectedDayNumber}
        onSelectDay={(dayNum) => {
          setSelectedDayNumber(dayNum);
          setAppData((prev) => {
            const cur = prev.dailyLogs[activeDate];
            if (!cur) return prev;
            return {
              ...prev,
              dailyLogs: {
                ...prev.dailyLogs,
                [activeDate]: {
                  ...cur,
                  dayNumber: dayNum,
                },
              },
            };
          });
        }}
        unit={appData.unit}
        onToggleUnit={handleToggleUnit}
        onOpenCalendar={() => setIsCalendarOpen(true)}
        onOpenPlateCalc={() => {
          setPlateCalcInitialWeight(appData.unit === 'lbs' ? 135 : 60);
          setIsPlateCalcOpen(true);
        }}
        onFinishWorkout={() => handleFinishSession()}
        isRestDay={!!currentPlan.isRestDay}
        activeSetsCount={currentSession.sets.length}
      />

      {/* Main Container */}
      <main className="max-w-4xl w-full mx-auto px-4 pt-4 space-y-4 flex-1">
        {/* Date & Week Control Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-900/60 p-3.5 rounded-2xl border border-zinc-800/80">
          {/* Left: Date Stepper */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleDateShift(-1)}
              className="p-2 bg-zinc-800/80 hover:bg-zinc-700 active:scale-95 text-zinc-300 rounded-xl transition-colors"
              title="Previous Day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              onClick={() => setIsCalendarOpen(true)}
              className="flex items-center gap-2 bg-zinc-950/60 hover:bg-zinc-950 px-3 py-1.5 rounded-xl border border-zinc-800/80 transition-colors"
              title="Open Workout Calendar"
            >
              <CalendarIcon className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-xs font-bold text-zinc-200">
                {formatDateLabel(activeDate)}
              </span>
              {isToday && (
                <span className="text-[10px] uppercase font-extrabold bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded">
                  Today
                </span>
              )}
            </button>

            <button
              onClick={() => handleDateShift(1)}
              className="p-2 bg-zinc-800/80 hover:bg-zinc-700 active:scale-95 text-zinc-300 rounded-xl transition-colors"
              title="Next Day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {!isToday && (
              <button
                onClick={handleJumpToToday}
                className="text-[11px] font-bold text-zinc-400 hover:text-white px-2 py-1 bg-zinc-800/50 hover:bg-zinc-800 rounded-lg transition-colors"
              >
                Today
              </button>
            )}
          </div>

          {/* Right: Week Selector & Settings & Calendar Shortcut */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsCalendarOpen(true)}
              className="px-3 py-1.5 bg-zinc-950/60 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-300 hover:text-white rounded-xl flex items-center gap-1.5 transition-colors"
            >
              <CalendarIcon className="w-3.5 h-3.5 text-emerald-400" />
              <span>Calendar</span>
            </button>

            {/* Week Periodization Selector (1 to 8) */}
            <div className="flex items-center gap-1.5 bg-zinc-950/60 px-2.5 py-1.5 rounded-xl border border-zinc-800/80 text-xs">
              <span className="text-[10px] font-bold text-zinc-400 uppercase">Week:</span>
              <select
                value={appData.currentWeek || 1}
                onChange={(e) => {
                  const wk = parseInt(e.target.value, 10);
                  setAppData((prev) => ({ ...prev, currentWeek: wk }));
                }}
                className="bg-transparent text-emerald-400 font-bold focus:outline-none cursor-pointer text-xs"
              >
                {Array.from({ length: 8 }).map((_, i) => (
                  <option key={i + 1} value={i + 1} className="bg-zinc-900 text-zinc-100">
                    Week {i + 1}
                  </option>
                ))}
              </select>
            </div>

            {/* Settings & Backup */}
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-2 bg-zinc-800/80 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 rounded-xl transition-colors"
              title="Settings and Backup"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Session Stopwatch Bar */}
        {!currentPlan.isRestDay && (
          <WorkoutSessionTimer
            startedAt={currentSession.startedAt}
            completedAt={currentSession.completedAt}
            isLiveActive={currentSession.isLiveActive}
            onStartSession={handleStartSession}
            onPauseSession={() => {}}
            onResumeSession={handleResumeSession}
            onResetSession={handleResetSession}
            onFinishSession={handleFinishSession}
            setsCount={currentSession.sets.length}
          />
        )}

        {/* Workout Info & Metrics Bar */}
        {!currentPlan.isRestDay ? (
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs uppercase font-extrabold tracking-widest text-emerald-400">
                    Day {currentPlan.dayNumber} Focus
                  </span>
                  <span className="text-xs text-zinc-500">•</span>
                  <span className="text-xs text-zinc-400 font-medium">{currentPlan.focus}</span>
                </div>
                <h1 className="text-2xl font-black text-white tracking-tight mt-0.5">
                  {currentPlan.title} — {currentPlan.subtitle}
                </h1>
              </div>

              {/* Quick Stat Badges */}
              <div className="flex items-center gap-2 shrink-0">
                <div className="bg-zinc-950/60 px-3 py-2 rounded-xl border border-zinc-800/80 text-center">
                  <div className="text-[10px] font-bold text-zinc-400 uppercase">Volume</div>
                  <div className="text-sm font-black text-white font-mono">
                    {appData.unit === 'lbs' ? kgToLbs(metrics.totalVolumeKg) : Math.round(metrics.totalVolumeKg)}{' '}
                    <span className="text-[10px] text-emerald-400">{appData.unit}</span>
                  </div>
                </div>

                <div className="bg-zinc-950/60 px-3 py-2 rounded-xl border border-zinc-800/80 text-center">
                  <div className="text-[10px] font-bold text-zinc-400 uppercase">Working Sets</div>
                  <div className="text-sm font-black text-white font-mono">
                    {metrics.workingSetsCount}
                  </div>
                </div>

                {metrics.assistedSetsCount > 0 && (
                  <div className="bg-zinc-950/60 px-3 py-2 rounded-xl border border-zinc-800/80 text-center">
                    <div className="text-[10px] font-bold text-amber-400 uppercase">Assisted</div>
                    <div className="text-sm font-black text-amber-400 font-mono">
                      {metrics.assistedSetsCount}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Daily Exercise Progress Bar */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-zinc-400">
                  {completedExercisesCount} of {totalExercisesCount} exercises completed
                </span>
                <span className="font-mono font-bold text-emerald-400">{progressPercent}%</span>
              </div>
              <div className="w-full bg-zinc-800 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-emerald-400 h-full rounded-full transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        ) : null}

        {/* Content: Exercises List OR Rest Day State */}
        {currentPlan.isRestDay ? (
          <RestDayCard onSelectDay={(dayNum) => setSelectedDayNumber(dayNum)} />
        ) : (
          <div className="space-y-4">
            {combinedExercises.map((exercise) => {
              const exerciseSets = currentSession.sets.filter((s) => s.exerciseId === exercise.id);
              const exerciseTiming = currentSession.exerciseTimings?.[exercise.id];
              return (
                <ExerciseCard
                  key={exercise.id}
                  exercise={exercise}
                  loggedSets={exerciseSets}
                  exerciseTiming={exerciseTiming}
                  onCompleteSet={handleCompleteSet}
                  onUncompleteSet={handleUncompleteSet}
                  onDeleteSet={handleDeleteSet}
                  onDeleteExercise={handleDeleteCustomExercise}
                  dailyLogs={appData.dailyLogs}
                  currentDate={activeDate}
                  unit={appData.unit}
                  onOpenHistory={(ex) => setHistoryModalExercise(ex)}
                  onOpenPlateCalc={(weightKg) => {
                    setPlateCalcInitialWeight(weightKg);
                    setIsPlateCalcOpen(true);
                  }}
                />
              );
            })}

            {/* Add Custom Exercise Action Card */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setIsAddExerciseOpen(true)}
                className="w-full py-4 border-2 border-dashed border-zinc-800 hover:border-emerald-500/50 hover:bg-zinc-900/50 rounded-2xl text-zinc-400 hover:text-emerald-400 transition-all flex items-center justify-center gap-2 text-sm font-bold active:scale-[0.99]"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Add Custom Exercise to Day {selectedDayNumber} ({currentPlan.title})</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Floating Rest Timer Bar & HUD */}
      <RestTimerBar
        timer={timerState}
        onUpdateTimer={handleUpdateTimer}
        onCancelTimer={handleCancelTimer}
        soundEnabled={appData.soundEnabled}
        onToggleSound={() =>
          setAppData((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
        }
        vibrationEnabled={appData.vibrationEnabled}
      />

      {/* Workout Calendar & Past History Modal */}
      {isCalendarOpen && (
        <WorkoutCalendarModal
          isOpen={isCalendarOpen}
          onClose={() => setIsCalendarOpen(false)}
          dailyLogs={appData.dailyLogs}
          customExercises={appData.customExercises}
          activeDate={activeDate}
          onSelectActiveDate={(d) => setActiveDate(d)}
          onUpdateDaySession={handleUpdateDaySession}
          onDeleteDaySession={handleDeleteDaySession}
          unit={appData.unit}
        />
      )}

      {/* Add Custom Exercise Modal */}
      {isAddExerciseOpen && (
        <AddExerciseModal
          isOpen={isAddExerciseOpen}
          onClose={() => setIsAddExerciseOpen(false)}
          dayNumber={selectedDayNumber}
          dayTitle={currentPlan.title}
          onAddExercise={handleAddCustomExercise}
        />
      )}

      {/* History Modal */}
      {historyModalExercise && (
        <HistoryModal
          exercise={historyModalExercise}
          onClose={() => setHistoryModalExercise(null)}
          dailyLogs={appData.dailyLogs}
          unit={appData.unit}
          onSelectExercise={(ex) => setHistoryModalExercise(ex)}
        />
      )}

      {/* Plate Calculator Modal */}
      {isPlateCalcOpen && (
        <PlateCalculatorModal
          initialWeightKg={plateCalcInitialWeight}
          unit={appData.unit}
          onClose={() => setIsPlateCalcOpen(false)}
        />
      )}

      {/* Workout Summary Modal */}
      {isSummaryOpen && (
        <WorkoutSummaryModal
          workoutPlan={currentPlan}
          workoutState={currentSession}
          unit={appData.unit}
          onClose={() => setIsSummaryOpen(false)}
          onSaveNotes={handleSaveSessionNotes}
        />
      )}

      {/* Settings & Data Backup Modal */}
      {isSettingsOpen && (
        <SettingsModal
          data={appData}
          onClose={() => setIsSettingsOpen(false)}
          onUpdateData={(newData) => setAppData(newData)}
        />
      )}
    </div>
  );
}
