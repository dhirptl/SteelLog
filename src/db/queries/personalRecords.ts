import { v4 as uuidv4 } from 'uuid';
import type { PersonalRecord, PRWithExercise } from '../../types';
import { epley } from '../../utils/oneRepMax';
import { useUIStore } from '../../store/uiStore';
import { getDb } from '../index';
import { mapPRRow } from '../rowMappers';

export async function insertPR(
  pr: Omit<PersonalRecord, 'synced_at'>
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO personal_records
     (id, user_id, exercise_id, weight_kg, reps, one_rep_max, achieved_at, synced_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`,
    [
      pr.id,
      pr.user_id,
      pr.exercise_id,
      pr.weight_kg,
      pr.reps,
      pr.one_rep_max,
      pr.achieved_at,
    ]
  );
}

export async function getLatestPR(
  userId: string,
  exerciseId: string
): Promise<PersonalRecord | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT * FROM personal_records
     WHERE user_id = ? AND exercise_id = ?
     ORDER BY one_rep_max DESC LIMIT 1`,
    [userId, exerciseId]
  );
  return row ? mapPRRow(row) : null;
}

export async function getAllPRs(userId: string): Promise<PRWithExercise[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT pr.*, e.name as exercise_name
     FROM personal_records pr
     JOIN exercises e ON pr.exercise_id = e.id
     WHERE pr.user_id = ?
     ORDER BY pr.achieved_at DESC`,
    [userId]
  );
  return rows.map((row) => ({
    ...mapPRRow(row),
    exercise_name: row.exercise_name as string,
  }));
}

export async function getMostRecentPR(userId: string): Promise<PRWithExercise | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT pr.*, e.name as exercise_name
     FROM personal_records pr
     JOIN exercises e ON pr.exercise_id = e.id
     WHERE pr.user_id = ?
     ORDER BY pr.achieved_at DESC LIMIT 1`,
    [userId]
  );
  if (!row) return null;
  return { ...mapPRRow(row), exercise_name: row.exercise_name as string };
}

export async function checkAndSavePR(
  userId: string,
  exerciseId: string,
  weightKg: number,
  reps: number
): Promise<boolean> {
  const newOneRM = epley(weightKg, reps);
  const existing = await getLatestPR(userId, exerciseId);

  if (!existing || newOneRM > existing.one_rep_max) {
    await insertPR({
      id: uuidv4(),
      user_id: userId,
      exercise_id: exerciseId,
      weight_kg: weightKg,
      reps,
      one_rep_max: newOneRM,
      achieved_at: new Date().toISOString(),
    });
    useUIStore.getState().showPRBanner(exerciseId);
    return true;
  }
  return false;
}

export async function countPRsThisWeek(userId: string): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) as c FROM personal_records
     WHERE user_id = ? AND achieved_at >= datetime('now', 'weekday 1', '-7 days', 'localtime')`,
    [userId]
  );
  return row?.c ?? 0;
}
