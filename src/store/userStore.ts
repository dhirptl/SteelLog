import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { User } from '../types';
import { LOCAL_DEV_USER_ID } from '../constants';

interface UserState {
  userId: string | null;
  name: string;
  email: string;
  weightUnit: 'kg' | 'lb';
  restTimerDefault: number;
  reminderEnabled: boolean;
  reminderTime: string;
  streak: number;
  setUser: (user: User) => void;
  setWeightUnit: (unit: 'kg' | 'lb') => void;
  setRestTimerDefault: (seconds: number) => void;
  setReminder: (enabled: boolean, time: string) => void;
  setStreak: (n: number) => void;
  clearUser: () => void;
  getEffectiveUserId: () => string;
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      userId: null,
      name: 'Athlete',
      email: '',
      weightUnit: 'kg',
      restTimerDefault: 90,
      reminderEnabled: false,
      reminderTime: '07:00',
      streak: 0,

      setUser: (user) =>
        set({
          userId: user.id,
          name: user.name,
          email: user.email,
        }),

      setWeightUnit: (unit) => set({ weightUnit: unit }),
      setRestTimerDefault: (seconds) => set({ restTimerDefault: seconds }),
      setReminder: (enabled, time) =>
        set({ reminderEnabled: enabled, reminderTime: time }),
      setStreak: (n) => set({ streak: n }),

      clearUser: () =>
        set({
          userId: null,
          name: 'Athlete',
          email: '',
          streak: 0,
        }),

      getEffectiveUserId: () => get().userId ?? LOCAL_DEV_USER_ID,
    }),
    {
      name: 'steellog-user',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
