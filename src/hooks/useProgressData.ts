import { useCallback, useEffect, useState } from 'react';
import type { Exercise, PRWithExercise } from '../types';
import { getMostRecentPR, getAllPRs } from '../db/queries/personalRecords';
import { getStrengthHistory, getLoggedExerciseIds } from '../db/queries/sets';
import { getDailyVolumeThisWeek } from '../db/queries/workouts';
import { getExerciseById } from '../db/queries/exercises';
import { last7Days, toISODate } from '../utils/dateHelpers';
import { useUserStore } from '../store/userStore';

export function useProgressData() {
  const userId = useUserStore((s) => s.getEffectiveUserId());
  const [recentPR, setRecentPR] = useState<PRWithExercise | null>(null);
  const [allPRs, setAllPRs] = useState<PRWithExercise[]>([]);
  const [loggedExercises, setLoggedExercises] = useState<Exercise[]>([]);
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('0001');
  const [strengthData, setStrengthData] = useState<{ date: string; oneRm: number }[]>([]);
  const [weeklyBars, setWeeklyBars] = useState<{ date: string; volume: number }[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [pr, prs, exerciseIds, dailyVol] = await Promise.all([
        getMostRecentPR(userId),
        getAllPRs(userId),
        getLoggedExerciseIds(userId),
        getDailyVolumeThisWeek(userId),
      ]);

      setRecentPR(pr);
      setAllPRs(prs);

      const exercises: Exercise[] = [];
      for (const id of exerciseIds.slice(0, 20)) {
        const ex = await getExerciseById(id);
        if (ex) exercises.push(ex);
      }
      setLoggedExercises(exercises);

      const exId = selectedExerciseId || exerciseIds[0] || '0001';
      const strength = await getStrengthHistory(userId, exId);
      setStrengthData(strength);

      const volMap = new Map(dailyVol.map((d) => [d.date, d.volume]));
      const bars = last7Days().map((date) => ({
        date,
        volume: volMap.get(date) ?? 0,
      }));
      setWeeklyBars(bars);
    } finally {
      setLoading(false);
    }
  }, [userId, selectedExerciseId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const selectExercise = useCallback(async (id: string) => {
    setSelectedExerciseId(id);
    const strength = await getStrengthHistory(userId, id);
    setStrengthData(strength);
  }, [userId]);

  return {
    recentPR,
    allPRs,
    loggedExercises,
    selectedExerciseId,
    strengthData,
    weeklyBars,
    loading,
    refresh,
    selectExercise,
    todayStr: toISODate(),
  };
}
