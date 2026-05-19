import { isSupabaseConfigured, supabase } from './supabase';
import { getUnsynced, markSynced, SYNC_TABLES } from '../db/queries/syncHelpers';

export async function syncPendingData(userId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;

  for (const table of SYNC_TABLES) {
    try {
      const unsynced = await getUnsynced(table, userId);
      if (unsynced.length === 0) continue;

      const { error } = await supabase.from(table).upsert(unsynced);
      if (!error) {
        const ids = unsynced.map((r) => r.id as string);
        await markSynced(table, ids);
      } else {
        console.warn(`Sync failed for ${table}:`, error.message);
      }
    } catch (e) {
      console.warn(`Sync error for ${table}:`, e);
    }
  }
}

export async function pullUserData(userId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;

  for (const table of SYNC_TABLES) {
    try {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .eq('user_id', userId);

      if (error || !data) continue;

      const { getDb } = await import('../db/index');
      const db = await getDb();

      for (const row of data) {
        const cols = Object.keys(row);
        const placeholders = cols.map(() => '?').join(',');
        await db.runAsync(
          `INSERT OR REPLACE INTO ${table} (${cols.join(',')}) VALUES (${placeholders})`,
          cols.map((c) => row[c as keyof typeof row] as string | number)
        );
      }
    } catch (e) {
      console.warn(`Pull error for ${table}:`, e);
    }
  }
}
