import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { ActiveExercise, ActiveSet } from '../types';

interface SessionState {
  workoutId: string | null;
  startedAt: string | null;
  exercises: ActiveExercise[];
  currentExerciseIndex: number;
  elapsedSeconds: number;
  startSession: (workoutId: string, exercises: ActiveExercise[]) => void;
  updateSet: (
    exerciseIdx: number,
    setIdx: number,
    data: Partial<ActiveSet>
  ) => void;
  addSet: (exerciseIdx: number) => void;
  completeSet: (exerciseIdx: number, setIdx: number) => void;
  nextExercise: () => void;
  endSession: () => void;
  tickTimer: () => void;
  setExercises: (exercises: ActiveExercise[]) => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set, get) => ({
      workoutId: null,
      startedAt: null,
      exercises: [],
      currentExerciseIndex: 0,
      elapsedSeconds: 0,

      startSession: (workoutId, exercises) =>
        set({
          workoutId,
          startedAt: new Date().toISOString(),
          exercises,
          currentExerciseIndex: 0,
          elapsedSeconds: 0,
        }),

      updateSet: (exerciseIdx, setIdx, data) => {
        const exercises = [...get().exercises];
        const sets = [...exercises[exerciseIdx].sets];
        sets[setIdx] = { ...sets[setIdx], ...data };
        exercises[exerciseIdx] = { ...exercises[exerciseIdx], sets };
        set({ exercises });
      },

      addSet: (exerciseIdx) => {
        const exercises = [...get().exercises];
        const last = exercises[exerciseIdx].sets[exercises[exerciseIdx].sets.length - 1];
        exercises[exerciseIdx].sets.push({
          id: `temp-${Date.now()}`,
          weightKg: last?.weightKg ?? 0,
          reps: last?.reps ?? 0,
          isCompleted: false,
        });
        set({ exercises });
      },

      completeSet: (exerciseIdx, setIdx) => {
        const exercises = [...get().exercises];
        const sets = [...exercises[exerciseIdx].sets];
        sets[setIdx] = { ...sets[setIdx], isCompleted: true };
        exercises[exerciseIdx] = { ...exercises[exerciseIdx], sets };
        set({ exercises });
      },

      nextExercise: () =>
        set((s) => ({
          currentExerciseIndex: Math.min(
            s.currentExerciseIndex + 1,
            s.exercises.length - 1
          ),
        })),

      endSession: () =>
        set({
          workoutId: null,
          startedAt: null,
          exercises: [],
          currentExerciseIndex: 0,
          elapsedSeconds: 0,
        }),

      tickTimer: () => set((s) => ({ elapsedSeconds: s.elapsedSeconds + 1 })),

      setExercises: (exercises) => set({ exercises }),
    }),
    {
      name: 'steellog-session',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        workoutId: state.workoutId,
        startedAt: state.startedAt,
        exercises: state.exercises,
        currentExerciseIndex: state.currentExerciseIndex,
        elapsedSeconds: state.elapsedSeconds,
      }),
    }
  )
);
