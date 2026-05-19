import * as SQLite from 'expo-sqlite';
import { DB_NAME } from '../constants';
import { runMigrations } from './migrations';

let dbInstance: SQLite.SQLiteDatabase | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync(DB_NAME);
  }
  return dbInstance;
}

export async function initDb(): Promise<void> {
  const db = await getDb();
  await runMigrations(db);
}
