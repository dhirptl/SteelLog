import type { SQLiteDatabase } from 'expo-sqlite';
import { CREATE_TABLES } from './schema';
import { seedDefaultExercises } from './queries/exercises';

export async function runMigrations(db: SQLiteDatabase): Promise<void> {
  let row: { version: number } | null = null;
  try {
    row = await db.getFirstAsync<{ version: number }>(
      'SELECT version FROM schema_version LIMIT 1'
    );
  } catch {
    row = null;
  }

  if (!row) {
    const statements = CREATE_TABLES.split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    for (const statement of statements) {
      await db.execAsync(statement + ';');
    }

    await db.runAsync('INSERT INTO schema_version (version) VALUES (?)', [1]);
    await seedDefaultExercises();
  }
}
