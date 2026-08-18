import React, { useState, useEffect } from 'react';
import { 
  Check, 
  Trash2, 
  History, 
  Disc, 
  ChevronDown, 
  ChevronUp, 
  Info, 
  Flame, 
  TrendingUp, 
  Clock, 
  Plus, 
  Minus,
  Sparkles,
  Zap,
  Users,
  ArrowUpRight,
  Play,
  CheckCircle2,
  Timer
} from 'lucide-react';
import { ExerciseDefinition, LoggedSet, DayWorkoutState, ExerciseTimingInfo } from '../types/workout';
import { 
  getPreviousExerciseStats, 
  getProgressionRecommendation, 
  kgToLbs, 
  lbsToKg, 
  estimate1RM,
  formatTimeOfDay,
  formatDuration
} from '../utils/storage';

export interface SetRowData {
  id: string;
  setIndex: number;
  label: string;
  isWarmup: boolean;
  isAssisted: boolean; // Spotter support
  targetReps: string;
  weight: number; // in current unit (kg or lbs)
  reps: number;
  isCompleted: boolean;
  completedSetId?: string;
  timestamp?: number;
  startedAt?: number;
  completedAt?: number;
}

interface ExerciseCardProps {
  exercise: ExerciseDefinition;
  loggedSets: LoggedSet[];
  exerciseTiming?: ExerciseTimingInfo;
  onCompleteSet: (
    exerciseId: string, 
    weightKg: number, 
    reps: number, 
    isWarmup: boolean,
    isAssisted: boolean,
    existingSetId?: string
  ) => void;
  onUncompleteSet: (setId: string) => void;
  onDeleteSet: (setId: string) => void;
  onDeleteExercise?: (exerciseId: string) => void;
  dailyLogs: Record<string, DayWorkoutState>;
  currentDate: string;
  unit: 'kg' | 'lbs';
  onOpenHistory: (exercise: ExerciseDefinition) => void;
  onOpenPlateCalc: (weightKg: number) => void;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
  exercise,
  loggedSets,
  exerciseTiming,
  onCompleteSet,
  onUncompleteSet,
  onDeleteSet,
  onDeleteExercise,
  dailyLogs,
  currentDate,
  unit,
  onOpenHistory,
  onOpenPlateCalc,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const previousStats = getPreviousExerciseStats(dailyLogs, exercise.id, currentDate);
  const progression = getProgressionRecommendation(exercise, dailyLogs, currentDate, unit);

  // Live timer tick for active exercise
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Target rep integer suggestion from repRange
  const defaultTargetReps = (() => {
    if (previousStats) return previousStats.lastReps;
    const match = exercise.repRange.match(/\d+/g);
    if (match && match.length > 0) {
      return parseInt(match[match.length - 1], 10);
    }
    return 10;
  })();

  // Default base weight for working sets
  const defaultWorkingWeightKg = previousStats
    ? previousStats.lastTopWeight
    : exercise.category === 'compound'
    ? 60
    : 20;

  // Warmup weight: roughly 50% of working weight rounded to 2.5kg
  const defaultWarmupWeightKg = Math.max(
    exercise.category === 'compound' ? 20 : 10,
    Math.round((defaultWorkingWeightKg * 0.5) / 2.5) * 2.5
  );

  // Maintain local state for all visible set rows
  const [rows, setRows] = useState<SetRowData[]>([]);

  // Generate or reconcile rows based on loggedSets and exercise definition
  useEffect(() => {
    const totalTargetWarmups = exercise.warmupSetsCount || 0;
    const totalTargetWorking = exercise.workSetsCount || 3;

    const newRows: SetRowData[] = [];

    // Map existing logged sets first
    loggedSets.forEach((logged, idx) => {
      const isWarmup = logged.isWarmup;
      const displayWeight = unit === 'lbs' ? kgToLbs(logged.weightKg) : logged.weightKg;
      const label = isWarmup ? `WU ${idx + 1}` : `Set ${idx + 1 - loggedSets.filter(s => s.isWarmup).length}`;
      
      newRows.push({
        id: logged.id,
        setIndex: idx + 1,
        label,
        isWarmup,
        isAssisted: !!logged.isAssisted,
        targetReps: exercise.repRange,
        weight: displayWeight,
        reps: logged.reps,
        isCompleted: true,
        completedSetId: logged.id,
        timestamp: logged.timestamp,
        startedAt: logged.startedAt,
        completedAt: logged.completedAt || logged.timestamp,
      });
    });

    // If logged sets are fewer than target plan, add remaining pending rows automatically!
    const warmupsLogged = loggedSets.filter((s) => s.isWarmup).length;
    const workingLogged = loggedSets.filter((s) => !s.isWarmup).length;

    // Remaining warmups
    for (let w = warmupsLogged; w < totalTargetWarmups; w++) {
      const warmupWeight = unit === 'lbs' ? kgToLbs(defaultWarmupWeightKg) : defaultWarmupWeightKg;
      newRows.push({
        id: `pending_wu_${exercise.id}_${w + 1}`,
        setIndex: newRows.length + 1,
        label: `WU ${w + 1}`,
        isWarmup: true,
        isAssisted: false,
        targetReps: '8–10',
        weight: warmupWeight,
        reps: 10,
        isCompleted: false,
      });
    }

    // Remaining working sets
    const defaultDisplayWorkingWeight = unit === 'lbs' ? kgToLbs(defaultWorkingWeightKg) : defaultWorkingWeightKg;
    const lastWorkingWeight = newRows.filter(r => !r.isWarmup && r.weight > 0).pop()?.weight || defaultDisplayWorkingWeight;

    for (let s = workingLogged; s < totalTargetWorking; s++) {
      newRows.push({
        id: `pending_work_${exercise.id}_${s + 1}`,
        setIndex: newRows.length + 1,
        label: `Set ${s + 1}`,
        isWarmup: false,
        isAssisted: false,
        targetReps: exercise.repRange,
        weight: lastWorkingWeight,
        reps: defaultTargetReps,
        isCompleted: false,
      });
    }

    // If user deleted all or custom sets exist, ensure at least 1 row exists
    if (newRows.length === 0) {
      newRows.push({
        id: `pending_work_${exercise.id}_1`,
        setIndex: 1,
        label: 'Set 1',
        isWarmup: false,
        isAssisted: false,
        targetReps: exercise.repRange,
        weight: defaultDisplayWorkingWeight,
        reps: defaultTargetReps,
        isCompleted: false,
      });
    }

    setRows(newRows);
  }, [exercise.id, exercise.warmupSetsCount, exercise.workSetsCount, exercise.repRange, loggedSets, unit]);

  // Plus / Minus Stepper Handlers for Weight & Reps
  const handleStepWeight = (rowId: string, delta: number) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        const newWeight = Math.max(0, Math.round((r.weight + delta) * 10) / 10);
        const updatedRow = { ...r, weight: newWeight };

        if (updatedRow.isCompleted && updatedRow.completedSetId) {
          const finalWeightKg = unit === 'lbs' ? lbsToKg(newWeight) : newWeight;
          onCompleteSet(
            exercise.id,
            finalWeightKg,
            updatedRow.reps,
            updatedRow.isWarmup,
            updatedRow.isAssisted,
            updatedRow.completedSetId
          );
        }

        return updatedRow;
      })
    );
  };

  const handleStepReps = (rowId: string, delta: number) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        const newReps = Math.max(1, r.reps + delta);
        const updatedRow = { ...r, reps: newReps };

        if (updatedRow.isCompleted && updatedRow.completedSetId) {
          const finalWeightKg = unit === 'lbs' ? lbsToKg(updatedRow.weight) : updatedRow.weight;
          onCompleteSet(
            exercise.id,
            finalWeightKg,
            newReps,
            updatedRow.isWarmup,
            updatedRow.isAssisted,
            updatedRow.completedSetId
          );
        }

        return updatedRow;
      })
    );
  };

  // Direct manual input update
  const handleUpdateRow = (rowId: string, updates: Partial<SetRowData>) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        const updatedRow = { ...r, ...updates };

        if (updatedRow.isCompleted && updatedRow.completedSetId) {
          const finalWeightKg = unit === 'lbs' ? lbsToKg(updatedRow.weight) : updatedRow.weight;
          onCompleteSet(
            exercise.id,
            finalWeightKg,
            updatedRow.reps,
            updatedRow.isWarmup,
            updatedRow.isAssisted,
            updatedRow.completedSetId
          );
        }

        return updatedRow;
      })
    );
  };

  // Toggle completion of a set row
  const handleToggleRowCompletion = (row: SetRowData) => {
    if (row.isCompleted && row.completedSetId) {
      onUncompleteSet(row.completedSetId);
    } else {
      const finalWeightKg = unit === 'lbs' ? lbsToKg(row.weight) : row.weight;
      onCompleteSet(
        exercise.id,
        finalWeightKg,
        row.reps,
        row.isWarmup,
        row.isAssisted
      );
    }
  };

  // Apply suggested progressive overload weight to all uncompleted working rows
  const handleApplySuggestedWeight = (suggestedKg: number) => {
    const displaySuggested = unit === 'lbs' ? kgToLbs(suggestedKg) : suggestedKg;
    setRows((prev) =>
      prev.map((r) => (!r.isWarmup && !r.isCompleted ? { ...r, weight: displaySuggested } : r))
    );
  };

  // Add an extra set row
  const handleAddExtraSet = () => {
    const lastRow = rows[rows.length - 1];
    const newWeight = lastRow ? lastRow.weight : (unit === 'lbs' ? kgToLbs(defaultWorkingWeightKg) : defaultWorkingWeightKg);
    const newReps = lastRow ? lastRow.reps : defaultTargetReps;
    const workingCount = rows.filter(r => !r.isWarmup).length + 1;

    const newRow: SetRowData = {
      id: `custom_${Date.now()}`,
      setIndex: rows.length + 1,
      label: `Set ${workingCount}`,
      isWarmup: false,
      isAssisted: false,
      targetReps: exercise.repRange,
      weight: newWeight,
      reps: newReps,
      isCompleted: false,
    };

    setRows((prev) => [...prev, newRow]);
  };

  // Remove a set row
  const handleRemoveRow = (row: SetRowData) => {
    if (row.isCompleted && row.completedSetId) {
      onDeleteSet(row.completedSetId);
    } else {
      setRows((prev) => prev.filter((r) => r.id !== row.id));
    }
  };

  // Calculate working sets done
  const completedWorkingSets = rows.filter((r) => r.isCompleted && !r.isWarmup);
  const isAllTargetCompleted = completedWorkingSets.length >= exercise.workSetsCount;

  // Real timing calculations for this exercise
  const firstSetLogged = loggedSets[0];
  const lastSetLogged = loggedSets[loggedSets.length - 1];
  const exerciseStartTime = exerciseTiming?.startedAt || (firstSetLogged ? firstSetLogged.timestamp : undefined);
  const exerciseEndTime = exerciseTiming?.completedAt || (isAllTargetCompleted && lastSetLogged ? lastSetLogged.timestamp : undefined);
  
  const activeExerciseDurationSecs = exerciseStartTime
    ? Math.max(0, Math.floor(((exerciseEndTime || currentTime) - exerciseStartTime) / 1000))
    : 0;

  // Weight step quantum (2.5kg for kg, 5lbs for lbs)
  const weightStep = unit === 'lbs' ? 5 : 2.5;

  return (
    <div
      className={`rounded-3xl border transition-all duration-300 overflow-hidden ${
        isAllTargetCompleted
          ? 'bg-zinc-900/70 border-emerald-500/40 shadow-lg shadow-emerald-500/5'
          : exercise.category === 'compound'
          ? 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'
          : 'bg-zinc-900/90 border-zinc-800/80 hover:border-zinc-700'
      }`}
    >
      {/* Header Bar */}
      <div className="p-4 md:p-5 flex items-start justify-between gap-3 border-b border-zinc-800/60 bg-zinc-900/95">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            {/* Category Badge */}
            <span
              className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md ${
                exercise.category === 'compound'
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                  : 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30'
              }`}
            >
              {exercise.category}
            </span>

            {/* Rest Duration Badge */}
            <span className="text-[11px] font-mono font-medium text-zinc-400 bg-zinc-800/80 px-2 py-0.5 rounded-md flex items-center gap-1">
              <Clock className="w-3 h-3 text-zinc-500" />
              {exercise.restSeconds}s rest
            </span>

            {/* Muscle Group */}
            {exercise.muscleGroup && (
              <span className="text-[11px] text-zinc-400 font-medium">
                • {exercise.muscleGroup}
              </span>
            )}

            {/* Custom Tag */}
            {exercise.isCustom && (
              <span className="text-[10px] font-bold text-cyan-400 bg-cyan-500/10 px-1.5 py-0.5 rounded border border-cyan-500/30">
                Custom
              </span>
            )}
          </div>

          {/* Exercise Title */}
          <div className="flex items-center gap-2">
            <h3 className={`text-base md:text-lg font-bold text-zinc-100 ${isAllTargetCompleted ? 'text-zinc-300' : ''}`}>
              {exercise.name}
            </h3>
            {isAllTargetCompleted && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                <Check className="w-3.5 h-3.5" /> Finished
              </span>
            )}
          </div>

          {/* Target sets & reps formula + Exercise Live Timer */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400 mt-1.5">
            <span className="font-semibold text-zinc-300">
              Target: {exercise.targetSets} sets × {exercise.repRange} reps
            </span>
            <span className="text-zinc-600">|</span>
            <span
              className={`font-mono font-semibold ${
                completedWorkingSets.length >= exercise.workSetsCount ? 'text-emerald-400' : 'text-zinc-400'
              }`}
            >
              {completedWorkingSets.length}/{exercise.workSetsCount} sets logged
            </span>

            {/* Real Timing Badge for Exercise Start / Finish */}
            {exerciseStartTime && (
              <>
                <span className="text-zinc-600">|</span>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] bg-zinc-950/80 px-2 py-0.5 rounded-md border border-zinc-800 text-zinc-300">
                  <Timer className={`w-3 h-3 ${isAllTargetCompleted ? 'text-emerald-400' : 'text-amber-400 animate-pulse'}`} />
                  <span>
                    {isAllTargetCompleted
                      ? `Took ${formatDuration(activeExerciseDurationSecs)} (${formatTimeOfDay(exerciseStartTime)} – ${formatTimeOfDay(exerciseEndTime)})`
                      : `Live: ${formatDuration(activeExerciseDurationSecs)} (Started ${formatTimeOfDay(exerciseStartTime)})`}
                  </span>
                </span>
              </>
            )}
          </div>

          {/* Notes description if available */}
          {exercise.notes && (
            <div className="mt-2 text-xs text-zinc-400 flex items-center gap-1.5 bg-zinc-950/40 px-2.5 py-1 rounded-lg border border-zinc-800/50">
              <Info className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <span>{exercise.notes}</span>
            </div>
          )}
        </div>

        {/* Action Controls in Header */}
        <div className="flex items-center gap-1 shrink-0">
          {exercise.isCustom && onDeleteExercise && (
            <button
              onClick={() => onDeleteExercise(exercise.id)}
              className="p-2 text-zinc-500 hover:text-rose-400 hover:bg-zinc-800 rounded-xl transition-colors"
              title="Delete custom exercise"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => {
              const activeWeight = rows.find(r => !r.isWarmup)?.weight || defaultWorkingWeightKg;
              onOpenPlateCalc(unit === 'lbs' ? lbsToKg(activeWeight) : activeWeight);
            }}
            className="p-2 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-xl transition-colors"
            title="Plate Calculator"
          >
            <Disc className="w-4 h-4" />
          </button>
          <button
            onClick={() => onOpenHistory(exercise)}
            className="p-2 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-xl transition-colors"
            title="Exercise History"
          >
            <History className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-xl transition-colors"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-3.5 md:p-5 space-y-4">
          {/* First Warmup Guidance Callout */}
          {exercise.warmupSetsCount > 0 && rows.some(r => r.isWarmup && !r.isCompleted) && (
            <div className="bg-amber-950/20 border border-amber-500/30 p-2.5 rounded-2xl flex items-center justify-between text-xs text-amber-300">
              <div className="flex items-center gap-2">
                <span className="text-base">🔥</span>
                <span>
                  <strong>First Warmup Set:</strong> Do 10 reps at ~50% weight ({unit === 'lbs' ? kgToLbs(defaultWarmupWeightKg) : defaultWarmupWeightKg} {unit}) to prime joints and activate target muscles before working sets.
                </span>
              </div>
            </div>
          )}

          {/* Progressive Overload Suggestion Banner */}
          {progression && progression.shouldProgress && (
            <div className="bg-emerald-950/40 border border-emerald-500/40 p-3 rounded-2xl flex items-center justify-between gap-3 text-xs">
              <div className="flex items-start gap-2.5">
                <Zap className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-emerald-300">
                    Weight Progression Recommended!
                  </div>
                  <div className="text-zinc-300 text-[11px] mt-0.5">
                    {progression.reason}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleApplySuggestedWeight(progression.suggestedWeightKg)}
                className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-zinc-950 font-extrabold text-[11px] rounded-xl transition-all shadow shrink-0 flex items-center gap-1"
              >
                <span>Apply {unit === 'lbs' ? kgToLbs(progression.suggestedWeightKg) : progression.suggestedWeightKg} {unit}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Structured Set Rows with Tactile Plus / Minus Stepper Buttons */}
          <div className="space-y-2">
            {rows.map((row) => {
              return (
                <div
                  key={row.id}
                  className={`p-3 rounded-2xl border transition-all duration-200 ${
                    row.isCompleted
                      ? 'bg-emerald-950/20 border-emerald-500/40 text-zinc-100 ring-1 ring-emerald-500/20'
                      : row.isWarmup
                      ? 'bg-zinc-950/50 border-amber-500/30 text-zinc-300'
                      : 'bg-zinc-950/80 border-zinc-800 text-zinc-200 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    {/* Left: Set Type Badge & Timestamp */}
                    <div className="flex items-center gap-2 min-w-[110px]">
                      <span
                        className={`text-xs font-mono font-extrabold px-2.5 py-1 rounded-xl whitespace-nowrap ${
                          row.isCompleted
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : row.isWarmup
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-zinc-800 text-zinc-300 border border-zinc-700'
                        }`}
                      >
                        {row.label}
                      </span>

                      {/* Real Timing: Time logged */}
                      {row.isCompleted && row.completedAt && (
                        <div className="text-[11px] font-mono text-zinc-400 flex items-center gap-1 bg-zinc-900 px-2 py-0.5 rounded-lg border border-zinc-800" title="Exact time logged">
                          <Clock className="w-3 h-3 text-zinc-500" />
                          <span>{formatTimeOfDay(row.completedAt)}</span>
                        </div>
                      )}
                    </div>

                    {/* Middle: Tactile Plus/Minus Controls for Weight & Reps */}
                    <div className="flex flex-wrap items-center gap-3 md:gap-5 flex-1 justify-start sm:justify-center">
                      {/* 1. Weight Stepper Control */}
                      <div className="flex items-center gap-1.5 bg-zinc-900/90 px-2 py-1 rounded-2xl border border-zinc-800">
                        <span className="text-[10px] font-bold text-zinc-500 uppercase mr-1">{unit}</span>
                        
                        <button
                          type="button"
                          onClick={() => handleStepWeight(row.id, -weightStep)}
                          className="w-7 h-7 bg-zinc-800 hover:bg-zinc-700 active:scale-90 text-zinc-200 hover:text-white rounded-lg flex items-center justify-center font-bold text-sm transition-all"
                          title={`Subtract ${weightStep}${unit}`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>

                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="1000"
                          value={row.weight === 0 ? '' : row.weight}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 0;
                            handleUpdateRow(row.id, { weight: val });
                          }}
                          placeholder="0"
                          className="w-14 text-center font-mono font-bold text-sm bg-transparent text-white focus:outline-none"
                        />

                        <button
                          type="button"
                          onClick={() => handleStepWeight(row.id, weightStep)}
                          className="w-7 h-7 bg-zinc-800 hover:bg-zinc-700 active:scale-90 text-zinc-200 hover:text-white rounded-lg flex items-center justify-center font-bold text-sm transition-all"
                          title={`Add ${weightStep}${unit}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* 2. Reps Stepper Control */}
                      <div className="flex items-center gap-1.5 bg-zinc-900/90 px-2 py-1 rounded-2xl border border-zinc-800">
                        <span className="text-[10px] font-bold text-zinc-500 uppercase mr-1">Reps</span>

                        <button
                          type="button"
                          onClick={() => handleStepReps(row.id, -1)}
                          className="w-7 h-7 bg-zinc-800 hover:bg-zinc-700 active:scale-90 text-zinc-200 hover:text-white rounded-lg flex items-center justify-center font-bold text-sm transition-all"
                          title="Minus 1 rep"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>

                        <input
                          type="number"
                          min="1"
                          max="300"
                          value={row.reps === 0 ? '' : row.reps}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10) || 0;
                            handleUpdateRow(row.id, { reps: val });
                          }}
                          placeholder="0"
                          className="w-11 text-center font-mono font-bold text-sm bg-transparent text-white focus:outline-none"
                        />

                        <button
                          type="button"
                          onClick={() => handleStepReps(row.id, 1)}
                          className="w-7 h-7 bg-zinc-800 hover:bg-zinc-700 active:scale-90 text-zinc-200 hover:text-white rounded-lg flex items-center justify-center font-bold text-sm transition-all"
                          title="Plus 1 rep"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* 3. Spotter / Supported Set Button */}
                      <button
                        type="button"
                        onClick={() => handleUpdateRow(row.id, { isAssisted: !row.isAssisted })}
                        className={`px-2 py-1.5 rounded-xl transition-all text-xs font-bold flex items-center gap-1 ${
                          row.isAssisted
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 ring-1 ring-amber-500/30'
                            : 'bg-zinc-900 border border-zinc-800 text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800'
                        }`}
                        title={row.isAssisted ? 'Spotter Assisted Set' : 'Mark as spotter assisted set'}
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span className="text-[11px]">{row.isAssisted ? 'Assisted' : 'Spot'}</span>
                      </button>
                    </div>

                    {/* Right: Complete Checkmark Button & Delete */}
                    <div className="flex items-center justify-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleRowCompletion(row)}
                        className={`px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all active:scale-90 font-bold text-xs ${
                          row.isCompleted
                            ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/20 hover:bg-emerald-400'
                            : 'bg-zinc-800 hover:bg-emerald-600 text-zinc-300 hover:text-white border border-zinc-700'
                        }`}
                        title={row.isCompleted ? 'Completed (Tap to uncomplete)' : 'Log set & start rest timer'}
                      >
                        <Check className={`w-4 h-4 stroke-[3] ${row.isCompleted ? 'text-zinc-950' : 'text-zinc-300'}`} />
                        <span>{row.isCompleted ? 'Done' : 'Log'}</span>
                      </button>

                      {/* Remove Set Button */}
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(row)}
                        className="p-2 text-zinc-600 hover:text-rose-400 hover:bg-zinc-800 rounded-xl transition-colors"
                        title="Remove set row"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Footer Action: Add Set Button & Rest Timer Info */}
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={handleAddExtraSet}
              className="px-3.5 py-2 bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-400" />
              <span>Add Set</span>
            </button>

            <div className="flex items-center gap-3 text-xs text-zinc-400 font-mono">
              <span>
                Rest Timer: <strong className="text-emerald-400">{exercise.restSeconds}s</strong>
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
