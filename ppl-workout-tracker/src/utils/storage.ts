import { 
  LoggedSet, 
  StoredAppData, 
  DayWorkoutState, 
  ExerciseHistoryPoint, 
  ExerciseDefinition,
  ProgressionRecommendation,
  ExerciseTimingInfo 
} from '../types/workout';

const STORAGE_KEY = 'ppl_tracker_data_v1';

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDateLabel(dateStr: string): string {
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export function formatFullDate(dateStr: string): string {
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  } catch {
    return dateStr;
  }
}

export function formatTimeOfDay(timestamp?: number, withSeconds = false): string {
  if (!timestamp) return '—';
  try {
    const d = new Date(timestamp);
    return d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: withSeconds ? '2-digit' : undefined,
      hour12: true,
    });
  } catch {
    return '—';
  }
}

export function formatDuration(seconds: number): string {
  if (seconds <= 0) return '0s';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hrs > 0) {
    return `${hrs}h ${mins}m`;
  }
  if (mins > 0) {
    return `${mins}m ${secs > 0 ? `${secs}s` : ''}`;
  }
  return `${secs}s`;
}

export function formatStopwatch(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function kgToLbs(kg: number): number {
  return Math.round(kg * 2.20462 * 10) / 10;
}

export function lbsToKg(lbs: number): number {
  return Math.round((lbs / 2.20462) * 10) / 10;
}

export function formatWeight(kg: number, unit: 'kg' | 'lbs'): string {
  if (unit === 'lbs') {
    return `${kgToLbs(kg)} lbs`;
  }
  return `${kg} kg`;
}

// Initial state with a default session for today
export function getInitialStorage(): StoredAppData {
  const today = getTodayDateString();
  const defaultState: StoredAppData = {
    unit: 'kg',
    currentWeek: 1,
    soundEnabled: true,
    vibrationEnabled: true,
    activeSessionDate: today,
    customExercises: {},
    dailyLogs: {
      [today]: {
        date: today,
        dayNumber: 1,
        weekNumber: 1,
        startedAt: undefined,
        completedAt: undefined,
        isLiveActive: false,
        exerciseTimings: {},
        sets: [],
      },
    },
  };

  if (typeof window === 'undefined') return defaultState;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw) as StoredAppData;
    if (!parsed.dailyLogs) parsed.dailyLogs = {};
    if (!parsed.activeSessionDate) parsed.activeSessionDate = today;
    if (!parsed.unit) parsed.unit = 'kg';
    if (parsed.soundEnabled === undefined) parsed.soundEnabled = true;
    if (parsed.vibrationEnabled === undefined) parsed.vibrationEnabled = true;
    if (!parsed.currentWeek) parsed.currentWeek = 1;
    if (!parsed.customExercises) parsed.customExercises = {};
    return parsed;
  } catch (e) {
    console.error('Failed to parse stored workout data', e);
    return defaultState;
  }
}

export function saveStorage(data: StoredAppData): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to persist workout data', e);
  }
}

// Lookup previous session stats for progressive overload comparison
export function getPreviousExerciseStats(
  dailyLogs: Record<string, DayWorkoutState>,
  exerciseId: string,
  currentDate: string
): { 
  lastTopWeight: number; 
  lastReps: number; 
  lastDate: string; 
  setsCount: number;
  hasAssistedSets: boolean;
  workingSets: LoggedSet[];
} | null {
  const pastDates = Object.keys(dailyLogs)
    .filter((d) => d < currentDate)
    .sort()
    .reverse();

  for (const date of pastDates) {
    const session = dailyLogs[date];
    if (!session || !session.sets) continue;
    const matchingSets = session.sets.filter((s) => s.exerciseId === exerciseId && !s.isWarmup);
    if (matchingSets.length > 0) {
      let maxWeight = 0;
      let maxReps = 0;
      let hasAssisted = false;

      matchingSets.forEach((s) => {
        if (s.isAssisted) hasAssisted = true;
        if (s.weightKg > maxWeight || (s.weightKg === maxWeight && s.reps > maxReps)) {
          maxWeight = s.weightKg;
          maxReps = s.reps;
        }
      });

      return {
        lastTopWeight: maxWeight,
        lastReps: maxReps,
        lastDate: date,
        setsCount: matchingSets.length,
        hasAssistedSets: hasAssisted,
        workingSets: matchingSets,
      };
    }
  }

  return null;
}

// Progressive Overload Progression Engine
export function getProgressionRecommendation(
  exercise: ExerciseDefinition,
  dailyLogs: Record<string, DayWorkoutState>,
  currentDate: string,
  unit: 'kg' | 'lbs'
): ProgressionRecommendation | null {
  const prevStats = getPreviousExerciseStats(dailyLogs, exercise.id, currentDate);
  if (!prevStats || prevStats.workingSets.length === 0) return null;

  const numbers = exercise.repRange.match(/\d+/g);
  if (!numbers || numbers.length === 0) return null;
  const topTargetRep = parseInt(numbers[numbers.length - 1], 10);

  const workingSets = prevStats.workingSets;
  const requiredSetsCount = Math.min(exercise.workSetsCount || 3, workingSets.length);

  const hasAssisted = workingSets.some((s) => s.isAssisted);
  if (hasAssisted) {
    return {
      shouldProgress: false,
      reason: 'Last session used spotter support. Hit all target reps unassisted before increasing weight.',
      suggestedWeightKg: prevStats.lastTopWeight,
      incrementKg: 0,
      lastTopWeightKg: prevStats.lastTopWeight,
      allSetsHitTopRep: false,
      hasAssistedSets: true,
    };
  }

  const allHitTop = workingSets.length >= requiredSetsCount && workingSets.every((s) => s.reps >= topTargetRep);

  const incrementKg = exercise.category === 'compound' ? 2.5 : 1.25;
  const suggestedWeightKg = prevStats.lastTopWeight + incrementKg;

  if (allHitTop) {
    const incText = unit === 'lbs' ? `${kgToLbs(incrementKg)} lbs` : `${incrementKg} kg`;
    return {
      shouldProgress: true,
      reason: `Hit ${topTargetRep} reps across all sets last session! Ready to progress +${incText}.`,
      suggestedWeightKg,
      incrementKg,
      lastTopWeightKg: prevStats.lastTopWeight,
      allSetsHitTopRep: true,
      hasAssistedSets: false,
    };
  }

  return {
    shouldProgress: false,
    reason: `Target: ${exercise.repRange} reps. Push for ${topTargetRep} clean reps on all sets at ${formatWeight(prevStats.lastTopWeight, unit)}.`,
    suggestedWeightKg: prevStats.lastTopWeight,
    incrementKg: 0,
    lastTopWeightKg: prevStats.lastTopWeight,
    allSetsHitTopRep: false,
    hasAssistedSets: false,
  };
}

// Get all-time history points for an exercise
export function getExerciseHistory(
  dailyLogs: Record<string, DayWorkoutState>,
  exerciseId: string
): ExerciseHistoryPoint[] {
  const history: ExerciseHistoryPoint[] = [];

  const dates = Object.keys(dailyLogs).sort();
  for (const date of dates) {
    const session = dailyLogs[date];
    if (!session || !session.sets) continue;
    const sets = session.sets.filter((s) => s.exerciseId === exerciseId);
    if (sets.length > 0) {
      const workingSets = sets.filter((s) => !s.isWarmup);
      const topSet = (workingSets.length > 0 ? workingSets : sets).reduce(
        (max, cur) => (cur.weightKg > max.weightKg ? cur : max),
        sets[0]
      );
      const volume = sets.reduce((acc, cur) => acc + cur.weightKg * cur.reps, 0);

      history.push({
        date,
        week: session.weekNumber || 1,
        maxWeightKg: topSet.weightKg,
        totalVolumeKg: volume,
        sets,
      });
    }
  }

  return history;
}

// Calculate total workout session volume & sets count
export function calculateWorkoutMetrics(sets: LoggedSet[]): {
  totalVolumeKg: number;
  workingSetsCount: number;
  warmupSetsCount: number;
  totalReps: number;
  assistedSetsCount: number;
} {
  let totalVolumeKg = 0;
  let workingSetsCount = 0;
  let warmupSetsCount = 0;
  let totalReps = 0;
  let assistedSetsCount = 0;

  for (const s of sets) {
    totalReps += s.reps;
    if (s.isAssisted) assistedSetsCount++;
    if (s.isWarmup) {
      warmupSetsCount++;
    } else {
      workingSetsCount++;
      totalVolumeKg += s.weightKg * s.reps;
    }
  }

  return { totalVolumeKg, workingSetsCount, warmupSetsCount, totalReps, assistedSetsCount };
}

// Estimate 1RM using Epley formula: 1RM = weight * (1 + reps / 30)
export function estimate1RM(weightKg: number, reps: number): number {
  if (reps <= 1) return weightKg;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}
