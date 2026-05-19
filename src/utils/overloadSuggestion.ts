import type { OverloadSuggestion, WorkoutSet } from '../types';

export function computeOverloadSuggestion(
  lastSets: WorkoutSet[]
): OverloadSuggestion | null {
  if (lastSets.length === 0) return null;

  const completed = lastSets.filter((s) => s.is_completed);
  if (completed.length === 0) return null;

  const heaviest = Math.max(...completed.map((s) => s.weight_kg));
  const avgReps = completed.reduce((a, s) => a + s.reps, 0) / completed.length;
  const delta = avgReps >= 8 ? 2.5 : 0;

  return {
    suggestedWeightKg: heaviest + delta,
    deltaKg: delta,
    basis:
      delta > 0
        ? `All sets completed at ${avgReps.toFixed(0)} reps — increase weight`
        : 'Maintain current weight',
  };
}
