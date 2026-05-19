import type { WorkoutSet } from '../../types';
import { getDb } from '../index';
import { mapSetRow } from '../rowMappers';

export async function insertSet(set: Omit<WorkoutSet, 'synced_at'>): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO workout_sets
     (id, workout_exercise_id, set_number, weight_kg, reps, is_completed, logged_at, synced_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`,
    [
      set.id,
      set.workout_exercise_id,
      set.set_number,
      set.weight_kg,
      set.reps,
      set.is_completed ? 1 : 0,
      set.logged_at,
    ]
  );
}

export async function getSetsForExercise(
  workoutExerciseId: string
): Promise<WorkoutSet[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM workout_sets WHERE workout_exercise_id = ? ORDER BY set_number ASC',
    [workoutExerciseId]
  );
  return rows.map(mapSetRow);
}

export async function getLastSessionSets(
  userId: string,
  exerciseId: string
): Promise<WorkoutSet[]> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ workout_exercise_id: string }>(
    `SELECT we.id as workout_exercise_id
     FROM workout_exercises we
     JOIN workouts w ON we.workout_id = w.id
     WHERE w.user_id = ? AND we.exercise_id = ? AND w.finished_at IS NOT NULL
     ORDER BY w.started_at DESC LIMIT 1`,
    [userId, exerciseId]
  );
  if (!row) return [];
  return getSetsForExercise(row.workout_exercise_id);
}

export async function updateSet(
  id: string,
  data: Partial<Pick<WorkoutSet, 'weight_kg' | 'reps' | 'is_completed'>>
): Promise<void> {
  const db = await getDb();
  const fields: string[] = [];
  const values: (string | number)[] = [];

  if (data.weight_kg !== undefined) {
    fields.push('weight_kg = ?');
    values.push(data.weight_kg);
  }
  if (data.reps !== undefined) {
    fields.push('reps = ?');
    values.push(data.reps);
  }
  if (data.is_completed !== undefined) {
    fields.push('is_completed = ?');
    values.push(data.is_completed ? 1 : 0);
  }

  if (fields.length === 0) return;
  fields.push('synced_at = NULL');
  values.push(id);
  await db.runAsync(
    `UPDATE workout_sets SET ${fields.join(', ')} WHERE id = ?`,
    values
  );
}

export async function getStrengthHistory(
  userId: string,
  exerciseId: string
): Promise<{ date: string; oneRm: number }[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ date: string; max_weight: number; max_reps: number }>(
    `SELECT DATE(w.started_at) as date,
            MAX(ws.weight_kg) as max_weight,
            MAX(ws.reps) as max_reps
     FROM workout_sets ws
     JOIN workout_exercises we ON ws.workout_exercise_id = we.id
     JOIN workouts w ON we.workout_id = w.id
     WHERE w.user_id = ? AND we.exercise_id = ? AND ws.is_completed = 1
     GROUP BY DATE(w.started_at)
     ORDER BY date ASC`,
    [userId, exerciseId]
  );

  const { epley } = await import('../../utils/oneRepMax');
  return rows.map((r) => ({
    date: r.date,
    oneRm: epley(r.max_weight, r.max_reps),
  }));
}

export async function getLoggedExerciseIds(userId: string): Promise<string[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ exercise_id: string }>(
    `SELECT DISTINCT we.exercise_id
     FROM workout_exercises we
     JOIN workouts w ON we.workout_id = w.id
     WHERE w.user_id = ?`,
    [userId]
  );
  return rows.map((r) => r.exercise_id);
}
