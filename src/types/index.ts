export interface User {
  id: string;
  email: string;
  name: string;
  created_at: string;
}

export interface BodyStat {
  id: string;
  user_id: string;
  weight_kg: number;
  height_cm: number;
  recorded_at: string;
  synced_at: string | null;
}

export interface Exercise {
  id: string;
  name: string;
  muscle_primary: string;
  muscles_secondary: string[];
  equipment: string;
  gif_url: string;
  instructions: string;
  cached_at: string;
}

export type WorkoutSplit =
  | 'push'
  | 'pull'
  | 'legs'
  | 'upper'
  | 'lower'
  | 'full'
  | 'custom';

export interface Workout {
  id: string;
  user_id: string;
  name: string;
  split: WorkoutSplit;
  started_at: string;
  finished_at: string | null;
  duration_seconds: number | null;
  notes: string;
  synced_at: string | null;
}

export interface WorkoutExercise {
  id: string;
  workout_id: string;
  exercise_id: string;
  order_index: number;
  synced_at: string | null;
}

export interface WorkoutSet {
  id: string;
  workout_exercise_id: string;
  set_number: number;
  weight_kg: number;
  reps: number;
  is_completed: boolean;
  logged_at: string;
  synced_at: string | null;
}

export interface PersonalRecord {
  id: string;
  user_id: string;
  exercise_id: string;
  weight_kg: number;
  reps: number;
  one_rep_max: number;
  achieved_at: string;
  synced_at: string | null;
}

export interface ActiveSet {
  id: string;
  weightKg: number;
  reps: number;
  isCompleted: boolean;
}

export interface ActiveExercise {
  workoutExerciseId: string;
  exercise: Exercise;
  sets: ActiveSet[];
}

export interface ActiveSession {
  workoutId: string | null;
  startedAt: string | null;
  exercises: ActiveExercise[];
  elapsedSeconds: number;
}

export interface WorkoutSummary extends Workout {
  exercise_count: number;
  total_volume: number;
}

export type DayStatusState = 'trained' | 'rest' | 'none' | 'today';

export interface DayStatus {
  date: string;
  state: DayStatusState;
}

export interface OverloadSuggestion {
  suggestedWeightKg: number;
  deltaKg: number;
  basis: string;
}

export interface PRWithExercise extends PersonalRecord {
  exercise_name: string;
}
