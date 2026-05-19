import { CACHE_TTL_DAYS, EXERCISEDB_BASE } from '../constants';
import type { Exercise } from '../types';
import {
  getExerciseById,
  searchExercisesByMuscle,
  searchExercisesByName,
  upsertExercise,
  upsertExercises,
} from '../db/queries/exercises';

function isCacheExpired(cachedAt: string): boolean {
  const cached = new Date(cachedAt).getTime();
  const ttl = CACHE_TTL_DAYS * 24 * 60 * 60 * 1000;
  return Date.now() - cached > ttl;
}

function mapAPIResponse(raw: Record<string, unknown>): Exercise {
  return {
    id: String(raw.id),
    name: String(raw.name),
    muscle_primary: String(raw.target ?? raw.bodyPart ?? 'chest'),
    muscles_secondary: (raw.secondaryMuscles as string[]) ?? [],
    equipment: String(raw.equipment ?? 'body weight'),
    gif_url: String(raw.gifUrl ?? ''),
    instructions: Array.isArray(raw.instructions)
      ? (raw.instructions as string[]).join(' ')
      : String(raw.instructions ?? ''),
    cached_at: new Date().toISOString(),
  };
}

function getApiKey(): string | null {
  const key = process.env.EXPO_PUBLIC_RAPIDAPI_KEY;
  return key && key.length > 0 ? key : null;
}

async function fetchFromAPI(path: string): Promise<unknown> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('ExerciseDB API key not configured');
  }

  const response = await fetch(`${EXERCISEDB_BASE}${path}`, {
    headers: {
      'X-RapidAPI-Key': apiKey,
      'X-RapidAPI-Host': 'exercisedb.p.rapidapi.com',
    },
  });

  if (response.status === 429) {
    throw new Error('Rate limited — try again in a few minutes');
  }

  if (!response.ok) {
    throw new Error('Exercise not found — try again when connected');
  }

  return response.json();
}

export async function getExercise(id: string): Promise<Exercise> {
  const cached = await getExerciseById(id);
  if (cached && !isCacheExpired(cached.cached_at)) return cached;

  try {
    const data = (await fetchFromAPI(`/exercises/exercise/${id}`)) as Record<
      string,
      unknown
    >;
    const exercise = mapAPIResponse(data);
    await upsertExercise(exercise);
    return exercise;
  } catch {
    if (cached) return cached;
    if (cached === null) {
      const fallback = await getExerciseById(id);
      if (fallback) return fallback;
    }
    throw new Error('Exercise not found — try again when connected');
  }
}

export async function searchByMuscle(muscle: string): Promise<Exercise[]> {
  const cached = await searchExercisesByMuscle(muscle);
  if (cached.length > 0) return cached;

  try {
    const data = (await fetchFromAPI(
      `/exercises/bodyPart/${encodeURIComponent(muscle)}`
    )) as Record<string, unknown>[];
    const exercises = data.map(mapAPIResponse);
    await upsertExercises(exercises);
    return exercises;
  } catch {
    return cached;
  }
}

export async function searchByName(name: string): Promise<Exercise[]> {
  const cached = await searchExercisesByName(name);
  if (cached.length > 0) return cached;

  try {
    const data = (await fetchFromAPI(
      `/exercises?search=${encodeURIComponent(name)}`
    )) as Record<string, unknown>[];
    const exercises = data.map(mapAPIResponse);
    await upsertExercises(exercises);
    return exercises;
  } catch {
    return cached;
  }
}
