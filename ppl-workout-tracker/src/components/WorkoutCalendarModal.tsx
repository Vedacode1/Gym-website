import React, { useState, useMemo } from 'react';
import { 
  X, 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Dumbbell, 
  Flame, 
  Trash2, 
  Plus, 
  Minus,
  Check, 
  Users, 
  Clock, 
  ArrowRight,
  Layers,
  Edit3
} from 'lucide-react';
import { 
  DayWorkoutState, 
  LoggedSet, 
  ExerciseDefinition, 
  StoredAppData 
} from '../types/workout';
import { PPL_WORKOUT_PLAN } from '../data/plan';
import { 
  formatDateLabel, 
  formatFullDate, 
  calculateWorkoutMetrics, 
  kgToLbs, 
  lbsToKg,
  formatTimeOfDay 
} from '../utils/storage';

interface WorkoutCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  dailyLogs: Record<string, DayWorkoutState>;
  customExercises?: Record<number, ExerciseDefinition[]>;
  activeDate: string;
  onSelectActiveDate: (date: string) => void;
  onUpdateDaySession: (date: string, updatedSession: DayWorkoutState) => void;
  onDeleteDaySession: (date: string) => void;
  unit: 'kg' | 'lbs';
}

export const WorkoutCalendarModal: React.FC<WorkoutCalendarModalProps> = ({
  isOpen,
  onClose,
  dailyLogs,
  customExercises = {},
  activeDate,
  onSelectActiveDate,
  onUpdateDaySession,
  onDeleteDaySession,
  unit,
}) => {
  const [currentMonthDate, setCurrentMonthDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string>(activeDate);

  // Month navigation
  const year = currentMonthDate.getFullYear();
  const month = currentMonthDate.getMonth(); // 0-indexed

  const monthName = currentMonthDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const handlePrevMonth = () => {
    setCurrentMonthDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonthDate(new Date(year, month + 1, 1));
  };

  const handleJumpToToday = () => {
    const today = new Date();
    setCurrentMonthDate(today);
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    setSelectedDate(todayStr);
  };

  // Generate calendar days
  const calendarGrid = useMemo(() => {
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    // Day of week for 1st day (0 = Sunday -> map to Monday start)
    let startDay = firstDayOfMonth.getDay() - 1;
    if (startDay === -1) startDay = 6; // Sunday becomes 6

    const totalDays = lastDayOfMonth.getDate();
    const days: { dateStr: string; dayNum: number; isCurrentMonth: boolean }[] = [];

    // Previous month padding
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startDay - 1; i >= 0; i--) {
      const d = prevMonthLastDay - i;
      const prevM = month === 0 ? 12 : month;
      const prevY = month === 0 ? year - 1 : year;
      const dateStr = `${prevY}-${String(prevM).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({ dateStr, dayNum: d, isCurrentMonth: false });
    }

    // Current month days
    for (let d = 1; d <= totalDays; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({ dateStr, dayNum: d, isCurrentMonth: true });
    }

    // Next month padding to fill grid
    const remaining = 42 - days.length;
    for (let d = 1; d <= remaining; d++) {
      const nextM = month + 2 > 12 ? 1 : month + 2;
      const nextY = month + 2 > 12 ? year + 1 : year;
      const dateStr = `${nextY}-${String(nextM).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({ dateStr, dayNum: d, isCurrentMonth: false });
    }

    return days;
  }, [year, month]);

  // Selected session details
  const selectedSession = dailyLogs[selectedDate];
  const selectedDayPlan = selectedSession
    ? PPL_WORKOUT_PLAN.find((p) => p.dayNumber === selectedSession.dayNumber) || PPL_WORKOUT_PLAN[0]
    : null;

  // Combine standard exercises with custom exercises for the selected day
  const allDayExercises = useMemo(() => {
    if (!selectedDayPlan) return [];
    const customs = customExercises[selectedDayPlan.dayNumber] || [];
    return [...selectedDayPlan.exercises, ...customs];
  }, [selectedDayPlan, customExercises]);

  const metrics = selectedSession ? calculateWorkoutMetrics(selectedSession.sets) : null;

  // Group logged sets by exerciseId for clean editing
  const setsByExercise = useMemo(() => {
    if (!selectedSession || !selectedSession.sets) return {};
    const map: Record<string, LoggedSet[]> = {};
    selectedSession.sets.forEach((set) => {
      if (!map[set.exerciseId]) map[set.exerciseId] = [];
      map[set.exerciseId].push(set);
    });
    return map;
  }, [selectedSession]);

  // Handlers for modifying sets in past workouts
  const handleUpdatePastSet = (setId: string, updates: Partial<LoggedSet>) => {
    if (!selectedSession) return;
    const updatedSets = selectedSession.sets.map((s) => (s.id === setId ? { ...s, ...updates } : s));
    onUpdateDaySession(selectedDate, {
      ...selectedSession,
      sets: updatedSets,
    });
  };

  const handleDeletePastSet = (setId: string) => {
    if (!selectedSession) return;
    const updatedSets = selectedSession.sets.filter((s) => s.id !== setId);
    onUpdateDaySession(selectedDate, {
      ...selectedSession,
      sets: updatedSets,
    });
  };

  const handleAddPastSet = (exerciseId: string) => {
    if (!selectedSession) return;
    const existing = selectedSession.sets.filter((s) => s.exerciseId === exerciseId);
    const last = existing[existing.length - 1];
    const newSet: LoggedSet = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      exerciseId,
      setNumber: existing.length + 1,
      isWarmup: false,
      isAssisted: false,
      weightKg: last ? last.weightKg : 50,
      reps: last ? last.reps : 10,
      timestamp: Date.now(),
    };
    onUpdateDaySession(selectedDate, {
      ...selectedSession,
      sets: [...selectedSession.sets, newSet],
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 md:p-6 overflow-y-auto">
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        {/* Top Header */}
        <div className="p-4 md:p-5 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/90">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
              <CalendarIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Workout Calendar & History Tracker</h2>
              <p className="text-xs text-zinc-400">
                Browse past sessions, track training frequency, and edit logged sets anytime
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body: Split layout for Calendar vs Day Detail */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-y-auto divide-y lg:divide-y-0 lg:divide-x divide-zinc-800">
          {/* Left Column: Calendar View (5 cols) */}
          <div className="lg:col-span-5 p-4 md:p-5 flex flex-col justify-between">
            <div>
              {/* Month Navigation */}
              <div className="flex items-center justify-between mb-4">
                <div className="font-bold text-white text-base">{monthName}</div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleJumpToToday}
                    className="px-2.5 py-1 text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg transition-colors"
                  >
                    Today
                  </button>
                  <button
                    onClick={handlePrevMonth}
                    className="p-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleNextMonth}
                    className="p-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Day-of-week headers */}
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-zinc-500 uppercase mb-2">
                <div>Mon</div>
                <div>Tue</div>
                <div>Wed</div>
                <div>Thu</div>
                <div>Fri</div>
                <div>Sat</div>
                <div>Sun</div>
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-1.5">
                {calendarGrid.map((item) => {
                  const session = dailyLogs[item.dateStr];
                  const hasSets = session && session.sets && session.sets.length > 0;
                  const isSelected = item.dateStr === selectedDate;
                  const isToday =
                    item.dateStr ===
                    `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;

                  return (
                    <button
                      key={item.dateStr}
                      onClick={() => setSelectedDate(item.dateStr)}
                      className={`h-12 md:h-14 p-1 rounded-xl flex flex-col items-center justify-between border transition-all text-xs relative ${
                        isSelected
                          ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300 ring-2 ring-emerald-500/20'
                          : isToday
                          ? 'border-zinc-600 bg-zinc-800/80 text-white'
                          : item.isCurrentMonth
                          ? 'border-zinc-800/60 bg-zinc-950/40 text-zinc-300 hover:bg-zinc-800/50'
                          : 'border-transparent text-zinc-600'
                      }`}
                    >
                      <span className={`font-mono text-[11px] ${isToday ? 'font-bold underline' : ''}`}>
                        {item.dayNum}
                      </span>

                      {/* Workout Indicator Dot / Pill */}
                      {hasSets ? (
                        <div className="w-full flex flex-col items-center">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                          <span className="text-[9px] font-mono text-emerald-400/90 font-bold truncate max-w-full px-0.5">
                            {session.sets.filter((s) => !s.isWarmup).length}s
                          </span>
                        </div>
                      ) : (
                        <span className="h-2" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Calendar Summary Legend */}
            <div className="mt-6 pt-4 border-t border-zinc-800 flex items-center justify-between text-[11px] text-zinc-400">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span>Logged Workout</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-600" />
                <span>Empty / Rest</span>
              </div>
            </div>
          </div>

          {/* Right Column: Selected Date Workout Sets & Inline Editor (7 cols) */}
          <div className="lg:col-span-7 p-4 md:p-5 flex flex-col bg-zinc-950/40 overflow-y-auto">
            {/* Selected Date Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-zinc-800">
              <div>
                <h3 className="text-base font-bold text-white">
                  {formatFullDate(selectedDate)}
                </h3>
                {selectedDayPlan && (
                  <p className="text-xs text-emerald-400 font-semibold mt-0.5">
                    Day {selectedDayPlan.dayNumber} — {selectedDayPlan.title} ({selectedDayPlan.focus})
                  </p>
                )}
              </div>

              {/* Set Active Session Date Button */}
              <div className="flex items-center gap-2">
                {selectedDate !== activeDate && (
                  <button
                    onClick={() => {
                      onSelectActiveDate(selectedDate);
                      onClose();
                    }}
                    className="px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
                  >
                    <span>Open in Tracker</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Metrics stats row */}
            {metrics && selectedSession && selectedSession.sets.length > 0 && (
              <div className="grid grid-cols-4 gap-2 my-4">
                <div className="bg-zinc-900 border border-zinc-800 p-2.5 rounded-xl text-center">
                  <div className="text-[10px] text-zinc-500 font-bold uppercase">Volume</div>
                  <div className="font-mono font-bold text-sm text-emerald-400">
                    {unit === 'lbs' ? kgToLbs(metrics.totalVolumeKg) : Math.round(metrics.totalVolumeKg)} {unit}
                  </div>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-2.5 rounded-xl text-center">
                  <div className="text-[10px] text-zinc-500 font-bold uppercase">Working Sets</div>
                  <div className="font-mono font-bold text-sm text-white">
                    {metrics.workingSetsCount}
                  </div>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-2.5 rounded-xl text-center">
                  <div className="text-[10px] text-zinc-500 font-bold uppercase">Total Reps</div>
                  <div className="font-mono font-bold text-sm text-white">
                    {metrics.totalReps}
                  </div>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-2.5 rounded-xl text-center">
                  <div className="text-[10px] text-zinc-500 font-bold uppercase">Assisted</div>
                  <div className="font-mono font-bold text-sm text-amber-400">
                    {metrics.assistedSetsCount}
                  </div>
                </div>
              </div>
            )}

            {/* Sets & Exercises for selected date */}
            <div className="space-y-4 flex-1">
              {!selectedSession || selectedSession.sets.length === 0 ? (
                <div className="text-center py-12 px-4 border border-dashed border-zinc-800 rounded-2xl my-auto">
                  <Dumbbell className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                  <div className="text-sm font-bold text-zinc-300">No workout logged for this date</div>
                  <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                    You can switch to this date in the main tracker to log a session, or tap "Open in Tracker" above.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {(Object.entries(setsByExercise) as [string, LoggedSet[]][]).map(([exerciseId, sets]) => {
                    const exerciseDef = allDayExercises.find((e) => e.id === exerciseId) || {
                      id: exerciseId,
                      name: exerciseId.replace(/_/g, ' '),
                      targetSets: '3',
                      workSetsCount: 3,
                      warmupSetsCount: 0,
                      repRange: '8–12',
                      category: 'isolation',
                      restSeconds: 90,
                    };

                    return (
                      <div key={exerciseId} className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-bold text-white">{exerciseDef.name}</h4>
                          <button
                            type="button"
                            onClick={() => handleAddPastSet(exerciseId)}
                            className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-[11px] font-bold rounded-lg flex items-center gap-1 transition-colors"
                          >
                            <Plus className="w-3 h-3 text-emerald-400" />
                            <span>Add Set</span>
                          </button>
                        </div>

                        {/* List of sets for this exercise */}
                        <div className="space-y-1.5">
                          {sets.map((set, idx) => {
                            const displayWeight = unit === 'lbs' ? kgToLbs(set.weightKg) : set.weightKg;
                            return (
                              <div
                                key={set.id}
                                className="flex items-center justify-between gap-2 bg-zinc-950/70 border border-zinc-800/80 px-2.5 py-1.5 rounded-xl text-xs"
                              >
                                {/* Set Label / Warmup Toggle */}
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleUpdatePastSet(set.id, { isWarmup: !set.isWarmup })}
                                    className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                                      set.isWarmup
                                        ? 'bg-amber-500/20 text-amber-300'
                                        : 'bg-emerald-500/20 text-emerald-300'
                                    }`}
                                    title="Click to toggle Warmup / Working set"
                                  >
                                    {set.isWarmup ? `WU ${idx + 1}` : `Set ${idx + 1}`}
                                  </button>
                                </div>

                                {/* Weight Input with Stepper */}
                                <div className="flex items-center gap-1 bg-zinc-900 px-1 py-0.5 rounded-lg border border-zinc-800">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const step = unit === 'lbs' ? 5 : 2.5;
                                      const current = displayWeight;
                                      const next = Math.max(0, current - step);
                                      handleUpdatePastSet(set.id, { weightKg: unit === 'lbs' ? lbsToKg(next) : next });
                                    }}
                                    className="p-1 text-zinc-400 hover:text-white rounded"
                                    title="Subtract weight"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <input
                                    type="number"
                                    step="0.5"
                                    value={displayWeight}
                                    onChange={(e) => {
                                      const val = parseFloat(e.target.value) || 0;
                                      const finalKg = unit === 'lbs' ? lbsToKg(val) : val;
                                      handleUpdatePastSet(set.id, { weightKg: finalKg });
                                    }}
                                    className="w-12 bg-transparent font-mono font-bold text-center text-white focus:outline-none text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const step = unit === 'lbs' ? 5 : 2.5;
                                      const current = displayWeight;
                                      const next = current + step;
                                      handleUpdatePastSet(set.id, { weightKg: unit === 'lbs' ? lbsToKg(next) : next });
                                    }}
                                    className="p-1 text-zinc-400 hover:text-white rounded"
                                    title="Add weight"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                  <span className="text-[10px] font-bold text-zinc-500 pr-1">{unit}</span>
                                </div>

                                {/* Reps Input with Stepper */}
                                <div className="flex items-center gap-1 bg-zinc-900 px-1 py-0.5 rounded-lg border border-zinc-800">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = Math.max(1, set.reps - 1);
                                      handleUpdatePastSet(set.id, { reps: next });
                                    }}
                                    className="p-1 text-zinc-400 hover:text-white rounded"
                                    title="Subtract rep"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <input
                                    type="number"
                                    min="1"
                                    max="300"
                                    value={set.reps}
                                    onChange={(e) => {
                                      const val = parseInt(e.target.value, 10) || 1;
                                      handleUpdatePastSet(set.id, { reps: val });
                                    }}
                                    className="w-8 bg-transparent font-mono font-bold text-center text-white focus:outline-none text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = set.reps + 1;
                                      handleUpdatePastSet(set.id, { reps: next });
                                    }}
                                    className="p-1 text-zinc-400 hover:text-white rounded"
                                    title="Add rep"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                  <span className="text-[10px] font-bold text-zinc-500 pr-1">reps</span>
                                </div>

                                {set.timestamp && (
                                  <span className="text-[10px] font-mono text-zinc-500 hidden md:inline">
                                    {formatTimeOfDay(set.timestamp)}
                                  </span>
                                )}

                                {/* Assisted Support Toggle */}
                                <button
                                  type="button"
                                  onClick={() => handleUpdatePastSet(set.id, { isAssisted: !set.isAssisted })}
                                  className={`p-1 rounded-lg text-[10px] font-bold transition-colors ${
                                    set.isAssisted
                                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                      : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800'
                                  }`}
                                  title={set.isAssisted ? 'Spotter Assisted Set' : 'Toggle Spotter Support'}
                                >
                                  <Users className="w-3.5 h-3.5" />
                                </button>

                                {/* Delete Set */}
                                <button
                                  type="button"
                                  onClick={() => handleDeletePastSet(set.id)}
                                  className="p-1 text-zinc-500 hover:text-rose-400 hover:bg-zinc-800 rounded transition-colors"
                                  title="Delete set"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {/* Delete entire day session button */}
                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Are you sure you want to delete all logged workout data for ${selectedDate}?`)) {
                          onDeleteDaySession(selectedDate);
                        }
                      }}
                      className="px-3 py-1.5 text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 border border-rose-500/20 rounded-xl transition-colors flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Day's Workout</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
