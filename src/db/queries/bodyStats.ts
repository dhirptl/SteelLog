import type { BodyStat } from '../../types';
import { getDb } from '../index';

function mapBodyStat(row: Record<string, unknown>): BodyStat {
  return {
    id: row.id as string,
    user_id: row.user_id as string,
    weight_kg: Number(row.weight_kg),
    height_cm: Number(row.height_cm),
    recorded_at: row.recorded_at as string,
    synced_at: (row.synced_at as string) ?? null,
  };
}

export async function insertBodyStat(stat: Omit<BodyStat, 'synced_at'>): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO body_stats
     (id, user_id, weight_kg, height_cm, recorded_at, synced_at)
     VALUES (?, ?, ?, ?, ?, NULL)`,
    [stat.id, stat.user_id, stat.weight_kg, stat.height_cm, stat.recorded_at]
  );
}

export async function getLatestBodyStat(userId: string): Promise<BodyStat | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    'SELECT * FROM body_stats WHERE user_id = ? ORDER BY recorded_at DESC LIMIT 1',
    [userId]
  );
  return row ? mapBodyStat(row) : null;
}

export async function getBodyStatHistory(
  userId: string,
  days = 90
): Promise<BodyStat[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM body_stats
     WHERE user_id = ? AND recorded_at >= datetime('now', '-' || ? || ' days')
     ORDER BY recorded_at ASC`,
    [userId, days]
  );
  return rows.map(mapBodyStat);
}
