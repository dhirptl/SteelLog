import type { Exercise, PersonalRecord, Workout, WorkoutSet } from '../types';

export function mapExerciseRow(row: Record<string, unknown>): Exercise {
  return {
    id: row.id as string,
    name: row.name as string,
    muscle_primary: row.muscle_primary as string,
    muscles_secondary: JSON.parse((row.muscles_secondary as string) || '[]'),
    equipment: row.equipment as string,
    gif_url: row.gif_url as string,
    instructions: row.instructions as string,
    cached_at: row.cached_at as string,
  };
}

export function mapWorkoutRow(row: Record<string, unknown>): Workout {
  return {
    id: row.id as string,
    user_id: row.user_id as string,
    name: row.name as string,
    split: row.split as Workout['split'],
    started_at: row.started_at as string,
    finished_at: (row.finished_at as string) ?? null,
    duration_seconds: row.duration_seconds != null ? Number(row.duration_seconds) : null,
    notes: (row.notes as string) ?? '',
    synced_at: (row.synced_at as string) ?? null,
  };
}

export function mapSetRow(row: Record<string, unknown>): WorkoutSet {
  return {
    id: row.id as string,
    workout_exercise_id: row.workout_exercise_id as string,
    set_number: Number(row.set_number),
    weight_kg: Number(row.weight_kg),
    reps: Number(row.reps),
    is_completed: Boolean(row.is_completed),
    logged_at: row.logged_at as string,
    synced_at: (row.synced_at as string) ?? null,
  };
}

export function mapPRRow(row: Record<string, unknown>): PersonalRecord {
  return {
    id: row.id as string,
    user_id: row.user_id as string,
    exercise_id: row.exercise_id as string,
    weight_kg: Number(row.weight_kg),
    reps: Number(row.reps),
    one_rep_max: Number(row.one_rep_max),
    achieved_at: row.achieved_at as string,
    synced_at: (row.synced_at as string) ?? null,
  };
}
