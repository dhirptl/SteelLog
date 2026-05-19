import { getDb } from '../index';

const SYNC_TABLES = [
  'workouts',
  'workout_exercises',
  'workout_sets',
  'body_stats',
  'personal_records',
] as const;

export type SyncTable = (typeof SYNC_TABLES)[number];

export async function getUnsynced(
  table: SyncTable,
  userId: string
): Promise<Record<string, unknown>[]> {
  const db = await getDb();

  if (table === 'workout_exercises') {
    return db.getAllAsync(
      `SELECT we.* FROM workout_exercises we
       JOIN workouts w ON we.workout_id = w.id
       WHERE w.user_id = ? AND we.synced_at IS NULL`,
      [userId]
    );
  }

  if (table === 'workout_sets') {
    return db.getAllAsync(
      `SELECT ws.* FROM workout_sets ws
       JOIN workout_exercises we ON ws.workout_exercise_id = we.id
       JOIN workouts w ON we.workout_id = w.id
       WHERE w.user_id = ? AND ws.synced_at IS NULL`,
      [userId]
    );
  }

  return db.getAllAsync(
    `SELECT * FROM ${table} WHERE user_id = ? AND synced_at IS NULL`,
    [userId]
  );
}

export async function markSynced(table: SyncTable, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = await getDb();
  const now = new Date().toISOString();
  const placeholders = ids.map(() => '?').join(',');
  await db.runAsync(
    `UPDATE ${table} SET synced_at = ? WHERE id IN (${placeholders})`,
    [now, ...ids]
  );
}

export { SYNC_TABLES };
