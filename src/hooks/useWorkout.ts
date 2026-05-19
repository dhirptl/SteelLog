import { useCallback, useEffect, useState } from 'react';
import type { DayStatus, Workout } from '../types';
import {
  getFinishedWorkoutsForStreak,
  getTodayWorkout,
  getTrainedDates,
  getWeeklyVolume,
} from '../db/queries/workouts';
import { countPRsThisWeek } from '../db/queries/personalRecords';
import { last7Days, toISODate } from '../utils/dateHelpers';
import { useUserStore } from '../store/userStore';

function computeStreak(workouts: Workout[]): number {
  if (workouts.length === 0) return 0;

  const dates = new Set(
    workouts.map((w) => w.started_at.split('T')[0])
  );
  let streak = 0;
  const cursor = new Date();
  cursor.setDate(cursor.getDate() - 1);

  while (true) {
    const key = toISODate(cursor);
    if (dates.has(key)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  const today = toISODate();
  if (dates.has(today)) streak++;

  return streak;
}

export function useWorkout() {
  const userId = useUserStore((s) => s.getEffectiveUserId());
  const setStreak = useUserStore((s) => s.setStreak);

  const [todayWorkout, setTodayWorkout] = useState<Workout | null>(null);
  const [weeklyVolume, setWeeklyVolume] = useState(0);
  const [prsThisWeek, setPrsThisWeek] = useState(0);
  const [calendarDays, setCalendarDays] = useState<DayStatus[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [today, volume, prs, trained, streakWorkouts] = await Promise.all([
        getTodayWorkout(userId),
        getWeeklyVolume(userId),
        countPRsThisWeek(userId),
        getTrainedDates(userId, 7),
        getFinishedWorkoutsForStreak(userId),
      ]);

      setTodayWorkout(today);
      setWeeklyVolume(volume);
      setPrsThisWeek(prs);

      const trainedSet = new Set(trained);
      const todayStr = toISODate();
      const days: DayStatus[] = last7Days().map((date) => {
        if (date === todayStr) return { date, state: 'today' };
        if (trainedSet.has(date)) return { date, state: 'trained' };
        return { date, state: 'none' };
      });
      setCalendarDays(days);

      const streak = computeStreak(streakWorkouts);
      setStreak(streak);
    } finally {
      setLoading(false);
    }
  }, [userId, setStreak]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    todayWorkout,
    weeklyVolume,
    prsThisWeek,
    calendarDays,
    loading,
    refresh,
  };
}
