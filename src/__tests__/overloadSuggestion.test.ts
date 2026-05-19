import { computeOverloadSuggestion } from '../utils/overloadSuggestion';
import type { WorkoutSet } from '../types';

const baseSet = (overrides: Partial<WorkoutSet>): WorkoutSet => ({
  id: '1',
  workout_exercise_id: 'we1',
  set_number: 1,
  weight_kg: 100,
  reps: 8,
  is_completed: true,
  logged_at: new Date().toISOString(),
  synced_at: null,
  ...overrides,
});

describe('computeOverloadSuggestion', () => {
  it('returns null for empty sets', () => {
    expect(computeOverloadSuggestion([])).toBeNull();
  });

  it('suggests +2.5kg when avg reps >= 8', () => {
    const result = computeOverloadSuggestion([
      baseSet({ weight_kg: 100, reps: 8 }),
      baseSet({ id: '2', set_number: 2, weight_kg: 100, reps: 10 }),
    ]);
    expect(result?.deltaKg).toBe(2.5);
    expect(result?.suggestedWeightKg).toBe(102.5);
  });

  it('suggests 0 delta when avg reps below 8', () => {
    const result = computeOverloadSuggestion([
      baseSet({ reps: 5 }),
    ]);
    expect(result?.deltaKg).toBe(0);
  });
});
