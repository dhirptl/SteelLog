import { useCallback, useEffect, useState } from 'react';
import type { Exercise, WorkoutSplit } from '../types';
import { getAllExercises, getExercisesByIds, SPLIT_DEFAULTS } from '../db/queries/exercises';

export function useExercises() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const all = await getAllExercises();
      setExercises(all);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const getDefaultsForSplit = useCallback(
    async (split: WorkoutSplit): Promise<Exercise[]> => {
      const ids = SPLIT_DEFAULTS[split];
      return getExercisesByIds(ids);
    },
    []
  );

  return { exercises, loading, refresh, getDefaultsForSplit };
}
