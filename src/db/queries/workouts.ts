import type { Workout, WorkoutExercise, WorkoutSummary } from '../../types';
import { getDb } from '../index';
import { mapWorkoutRow } from '../rowMappers';

export async function insertWorkout(
  workout: Omit<Workout, 'synced_at'>
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO workouts
     (id, user_id, name, split, started_at, finished_at, duration_seconds, notes, synced_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
    [
      workout.id,
      workout.user_id,
      workout.name,
      workout.split,
      workout.started_at,
      workout.finished_at,
      workout.duration_seconds,
      workout.notes,
    ]
  );
}

export async function getTodayWorkout(userId: string): Promise<Workout | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT * FROM workouts
     WHERE user_id = ? AND DATE(started_at) = DATE('now', 'localtime')
     ORDER BY started_at DESC LIMIT 1`,
    [userId]
  );
  return row ? mapWorkoutRow(row) : null;
}

export async function finishWorkout(
  id: string,
  finishedAt: string,
  durationSecs: number
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE workouts SET finished_at = ?, duration_seconds = ?, synced_at = NULL WHERE id = ?',
    [finishedAt, durationSecs, id]
  );
}

export async function getRecentWorkouts(
  userId: string,
  limit = 30
): Promise<WorkoutSummary[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT w.*,
            COUNT(DISTINCT we.id) as exercise_count,
            COALESCE(SUM(ws.weight_kg * ws.reps), 0) as total_volume
     FROM workouts w
     LEFT JOIN workout_exercises we ON we.workout_id = w.id
     LEFT JOIN workout_sets ws ON ws.workout_exercise_id = we.id
     WHERE w.user_id = ? AND w.finished_at IS NOT NULL
     GROUP BY w.id
     ORDER BY w.started_at DESC
     LIMIT ?`,
    [userId, limit]
  );

  return rows.map((row) => ({
    ...mapWorkoutRow(row),
    exercise_count: Number(row.exercise_count),
    total_volume: Number(row.total_volume),
  }));
}

export async function deleteWorkout(id: string): Promise<void> {
  const db = await getDb();
  const exercises = await db.getAllAsync<{ id: string }>(
    'SELECT id FROM workout_exercises WHERE workout_id = ?',
    [id]
  );
  for (const we of exercises) {
    await db.runAsync('DELETE FROM workout_sets WHERE workout_exercise_id = ?', [
      we.id,
    ]);
  }
  await db.runAsync('DELETE FROM workout_exercises WHERE workout_id = ?', [id]);
  await db.runAsync('DELETE FROM workouts WHERE id = ?', [id]);
}

export async function insertWorkoutExercise(
  we: Omit<WorkoutExercise, 'synced_at'>
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO workout_exercises
     (id, workout_id, exercise_id, order_index, synced_at)
     VALUES (?, ?, ?, ?, NULL)`,
    [we.id, we.workout_id, we.exercise_id, we.order_index]
  );
}

export async function getWorkoutExercises(
  workoutId: string
): Promise<WorkoutExercise[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM workout_exercises WHERE workout_id = ? ORDER BY order_index ASC',
    [workoutId]
  );
  return rows.map((row) => ({
    id: row.id as string,
    workout_id: row.workout_id as string,
    exercise_id: row.exercise_id as string,
    order_index: Number(row.order_index),
    synced_at: (row.synced_at as string) ?? null,
  }));
}

export async function getWeeklyVolume(userId: string): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(ws.weight_kg * ws.reps), 0) as total
     FROM workout_sets ws
     JOIN workout_exercises we ON ws.workout_exercise_id = we.id
     JOIN workouts w ON we.workout_id = w.id
     WHERE w.user_id = ?
       AND w.started_at >= datetime('now', 'weekday 1', '-7 days', 'localtime')`,
    [userId]
  );
  return row?.total ?? 0;
}

export async function getTrainedDates(
  userId: string,
  days: number
): Promise<string[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ d: string }>(
    `SELECT DISTINCT DATE(started_at) as d FROM workouts
     WHERE user_id = ? AND finished_at IS NOT NULL
       AND started_at >= datetime('now', '-' || ? || ' days', 'localtime')
     ORDER BY d ASC`,
    [userId, days]
  );
  return rows.map((r) => r.d);
}

export async function getFinishedWorkoutsForStreak(
  userId: string,
  limit = 60
): Promise<Workout[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM workouts
     WHERE user_id = ? AND finished_at IS NOT NULL
     ORDER BY started_at DESC LIMIT ?`,
    [userId, limit]
  );
  return rows.map(mapWorkoutRow);
}

export async function getDailyVolumeThisWeek(
  userId: string
): Promise<{ date: string; volume: number }[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ date: string; volume: number }>(
    `SELECT DATE(w.started_at) as date,
            COALESCE(SUM(ws.weight_kg * ws.reps), 0) as volume
     FROM workouts w
     LEFT JOIN workout_exercises we ON we.workout_id = w.id
     LEFT JOIN workout_sets ws ON ws.workout_exercise_id = we.id
     WHERE w.user_id = ?
       AND w.started_at >= datetime('now', 'weekday 1', '-7 days', 'localtime')
     GROUP BY DATE(w.started_at)`,
    [userId]
  );
  return rows;
}
