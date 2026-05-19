import { create } from 'zustand';

interface UIState {
  restTimerSeconds: number;
  restTimerRunning: boolean;
  selectedCalendarDate: string | null;
  overloadDismissed: boolean;
  prBannerExerciseId: string | null;
  sessionSummary: string | null;
  setRestTimer: (seconds: number) => void;
  startRestTimer: () => void;
  stopRestTimer: () => void;
  resetRestTimer: (defaultSeconds: number) => void;
  setSelectedCalendarDate: (date: string | null) => void;
  dismissOverload: () => void;
  showPRBanner: (exerciseId: string) => void;
  clearPRBanner: () => void;
  setSessionSummary: (msg: string | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  restTimerSeconds: 90,
  restTimerRunning: false,
  selectedCalendarDate: null,
  overloadDismissed: false,
  prBannerExerciseId: null,
  sessionSummary: null,

  setRestTimer: (seconds) => set({ restTimerSeconds: seconds }),
  startRestTimer: () => set({ restTimerRunning: true }),
  stopRestTimer: () => set({ restTimerRunning: false }),
  resetRestTimer: (defaultSeconds) =>
    set({ restTimerSeconds: defaultSeconds, restTimerRunning: false }),
  setSelectedCalendarDate: (date) => set({ selectedCalendarDate: date }),
  dismissOverload: () => set({ overloadDismissed: true }),
  showPRBanner: (exerciseId) => set({ prBannerExerciseId: exerciseId }),
  clearPRBanner: () => set({ prBannerExerciseId: null }),
  setSessionSummary: (msg) => set({ sessionSummary: msg }),
}));
