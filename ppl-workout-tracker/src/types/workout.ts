export type ExerciseCategory = 'compound' | 'isolation';

export interface ExerciseDefinition {
  id: string;
  name: string;
  targetSets: string; // e.g. "1 WU + 3" or "3" or "3/side" or "2 WU + 3"
  workSetsCount: number; // numeric working sets to track completion, e.g. 3
  warmupSetsCount: number; // warmup sets count, e.g. 1
  repRange: string; // e.g. "6–8" or "12–15" or "Max"
  category: ExerciseCategory;
  restSeconds: number;
  notes?: string;
  muscleGroup?: string;
  isCustom?: boolean;
}

export interface WorkoutDayPlan {
  dayNumber: number; // 1 to 7
  title: string;
  subtitle: string;
  focus: string;
  isRestDay?: boolean;
  exercises: ExerciseDefinition[];
}

export interface LoggedSet {
  id: string;
  exerciseId: string;
  setNumber: number;
  isWarmup: boolean;
  isAssisted?: boolean; // Spotter support or machine-assisted flag
  weightKg: number;
  reps: number;
  rpe?: number;
  timestamp: number; // Completion timestamp
  startedAt?: number; // Exact time when set was started
  completedAt?: number; // Exact time when set was logged/completed
  durationSeconds?: number; // Set duration or time taken
  notes?: string;
}

export interface ExerciseTimingInfo {
  startedAt?: number;
  completedAt?: number;
  durationSeconds?: number;
}

export interface DayWorkoutState {
  date: string; // YYYY-MM-DD
  dayNumber: number;
  weekNumber: number; // 1 to 8
  startedAt?: number;
  completedAt?: number;
  isLiveActive?: boolean;
  pausedDurationSeconds?: number;
  exerciseTimings?: Record<string, ExerciseTimingInfo>; // exerciseId -> timing info
  sets: LoggedSet[];
  notes?: string;
}

export interface StoredAppData {
  unit: 'kg' | 'lbs';
  currentWeek: number;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  dailyLogs: Record<string, DayWorkoutState>; // key: "YYYY-MM-DD"
  activeSessionDate: string; // "YYYY-MM-DD"
  customExercises?: Record<number, ExerciseDefinition[]>; // dayNumber -> custom exercises
}

export interface ExerciseHistoryPoint {
  date: string;
  week: number;
  maxWeightKg: number;
  totalVolumeKg: number;
  sets: LoggedSet[];
}

export interface ProgressionRecommendation {
  shouldProgress: boolean;
  reason: string;
  suggestedWeightKg: number;
  incrementKg: number;
  lastTopWeightKg: number;
  allSetsHitTopRep: boolean;
  hasAssistedSets: boolean;
}
