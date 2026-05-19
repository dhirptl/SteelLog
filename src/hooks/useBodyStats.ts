import { useCallback, useEffect, useState } from 'react';
import type { BodyStat } from '../types';
import {
  getBodyStatHistory,
  getLatestBodyStat,
  insertBodyStat,
} from '../db/queries/bodyStats';
import { useUserStore } from '../store/userStore';
import { v4 as uuidv4 } from 'uuid';

export function useBodyStats() {
  const userId = useUserStore((s) => s.getEffectiveUserId());
  const [latest, setLatest] = useState<BodyStat | null>(null);
  const [history, setHistory] = useState<BodyStat[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [l, h] = await Promise.all([
        getLatestBodyStat(userId),
        getBodyStatHistory(userId, 90),
      ]);
      setLatest(l);
      setHistory(h);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logWeight = useCallback(
    async (weightKg: number, heightCm: number, recordedAt?: string) => {
      await insertBodyStat({
        id: uuidv4(),
        user_id: userId,
        weight_kg: weightKg,
        height_cm: heightCm,
        recorded_at: recordedAt ?? new Date().toISOString(),
      });
      await refresh();
    },
    [userId, refresh]
  );

  const bmi = latest
    ? Math.round((latest.weight_kg / (latest.height_cm / 100) ** 2) * 10) / 10
    : null;

  const trend =
    history.length >= 2
      ? latest!.weight_kg - history[Math.max(0, history.length - 30)].weight_kg
      : 0;

  return { latest, history, bmi, trend, loading, refresh, logWeight };
}
