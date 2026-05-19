import type { WorkoutSplit } from '../../types';
import type { Exercise } from '../../types';
import { getDb } from '../index';
import { mapExerciseRow } from '../rowMappers';

const DEFAULT_EXERCISES: Omit<Exercise, 'cached_at'>[] = [
  { id: '0001', name: 'Bench Press', muscle_primary: 'chest', muscles_secondary: ['triceps', 'shoulders'], equipment: 'barbell', gif_url: '', instructions: '' },
  { id: '0002', name: 'Overhead Press', muscle_primary: 'shoulders', muscles_secondary: ['triceps'], equipment: 'barbell', gif_url: '', instructions: '' },
  { id: '0003', name: 'Incline Dumbbell Press', muscle_primary: 'chest', muscles_secondary: ['triceps'], equipment: 'dumbbell', gif_url: '', instructions: '' },
  { id: '0004', name: 'Tricep Dips', muscle_primary: 'upper arms', muscles_secondary: ['chest'], equipment: 'body weight', gif_url: '', instructions: '' },
  { id: '0005', name: 'Lateral Raises', muscle_primary: 'shoulders', muscles_secondary: [], equipment: 'dumbbell', gif_url: '', instructions: '' },
  { id: '0006', name: 'Barbell Row', muscle_primary: 'back', muscles_secondary: ['biceps'], equipment: 'barbell', gif_url: '', instructions: '' },
  { id: '0007', name: 'Pull-Ups', muscle_primary: 'back', muscles_secondary: ['biceps'], equipment: 'body weight', gif_url: '', instructions: '' },
  { id: '0008', name: 'Face Pulls', muscle_primary: 'shoulders', muscles_secondary: ['back'], equipment: 'cable', gif_url: '', instructions: '' },
  { id: '0009', name: 'Bicep Curls', muscle_primary: 'upper arms', muscles_secondary: [], equipment: 'dumbbell', gif_url: '', instructions: '' },
  { id: '0010', name: 'Hammer Curls', muscle_primary: 'upper arms', muscles_secondary: [], equipment: 'dumbbell', gif_url: '', instructions: '' },
  { id: '0011', name: 'Barbell Squat', muscle_primary: 'upper legs', muscles_secondary: ['glutes'], equipment: 'barbell', gif_url: '', instructions: '' },
  { id: '0012', name: 'Romanian Deadlift', muscle_primary: 'upper legs', muscles_secondary: ['back'], equipment: 'barbell', gif_url: '', instructions: '' },
  { id: '0013', name: 'Leg Press', muscle_primary: 'upper legs', muscles_secondary: [], equipment: 'machine', gif_url: '', instructions: '' },
  { id: '0014', name: 'Leg Curl', muscle_primary: 'upper legs', muscles_secondary: [], equipment: 'machine', gif_url: '', instructions: '' },
  { id: '0015', name: 'Calf Raises', muscle_primary: 'lower legs', muscles_secondary: [], equipment: 'machine', gif_url: '', instructions: '' },
  { id: '0016', name: 'Tricep Pushdown', muscle_primary: 'upper arms', muscles_secondary: [], equipment: 'cable', gif_url: '', instructions: '' },
  { id: '0017', name: 'Leg Extension', muscle_primary: 'upper legs', muscles_secondary: [], equipment: 'machine', gif_url: '', instructions: '' },
  { id: '0018', name: 'Hip Thrust', muscle_primary: 'upper legs', muscles_secondary: ['glutes'], equipment: 'barbell', gif_url: '', instructions: '' },
  { id: '0019', name: 'Deadlift', muscle_primary: 'back', muscles_secondary: ['upper legs'], equipment: 'barbell', gif_url: '', instructions: '' },
];

export const SPLIT_DEFAULTS: Record<WorkoutSplit, string[]> = {
  push: ['0001', '0002', '0003', '0004', '0005'],
  pull: ['0006', '0007', '0008', '0009', '0010'],
  legs: ['0011', '0012', '0013', '0014', '0015'],
  upper: ['0001', '0006', '0002', '0007', '0016'],
  lower: ['0011', '0012', '0013', '0017', '0018'],
  full: ['0011', '0001', '0006', '0002', '0019'],
  custom: [],
};

export async function seedDefaultExercises(): Promise<void> {
  const db = await getDb();
  const count = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) as c FROM exercises'
  );
  if ((count?.c ?? 0) > 0) return;

  const now = new Date().toISOString();
  for (const ex of DEFAULT_EXERCISES) {
    await upsertExercise({ ...ex, cached_at: now });
  }
}

export async function getExerciseById(id: string): Promise<Exercise | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    'SELECT * FROM exercises WHERE id = ?',
    [id]
  );
  return row ? mapExerciseRow(row) : null;
}

export async function upsertExercise(exercise: Exercise): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO exercises
     (id, name, muscle_primary, muscles_secondary, equipment, gif_url, instructions, cached_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      exercise.id,
      exercise.name,
      exercise.muscle_primary,
      JSON.stringify(exercise.muscles_secondary),
      exercise.equipment,
      exercise.gif_url,
      exercise.instructions,
      exercise.cached_at,
    ]
  );
}

export async function upsertExercises(exercises: Exercise[]): Promise<void> {
  for (const ex of exercises) {
    await upsertExercise(ex);
  }
}

export async function searchExercisesByMuscle(muscle: string): Promise<Exercise[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM exercises WHERE muscle_primary = ? OR muscles_secondary LIKE ?',
    [muscle, `%${muscle}%`]
  );
  return rows.map(mapExerciseRow);
}

export async function searchExercisesByName(query: string): Promise<Exercise[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM exercises WHERE name LIKE ?',
    [`%${query}%`]
  );
  return rows.map(mapExerciseRow);
}

export async function getAllExercises(): Promise<Exercise[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM exercises ORDER BY name ASC'
  );
  return rows.map(mapExerciseRow);
}

export async function getExercisesByIds(ids: string[]): Promise<Exercise[]> {
  if (ids.length === 0) return [];
  const db = await getDb();
  const placeholders = ids.map(() => '?').join(',');
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM exercises WHERE id IN (${placeholders})`,
    ids
  );
  const byId = new Map(rows.map((r) => [r.id as string, mapExerciseRow(r)]));
  return ids.map((id) => byId.get(id)).filter((e): e is Exercise => !!e);
}
