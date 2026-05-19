import { useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { v4 as uuidv4 } from 'uuid';
import type { Exercise, WorkoutSplit } from '../../src/types';
import { useExercises } from '../../src/hooks/useExercises';
import { useUserStore } from '../../src/store/userStore';
import { useSessionStore } from '../../src/store/sessionStore';
import { insertWorkout, insertWorkoutExercise } from '../../src/db/queries/workouts';
import { colors, spacing, typography } from '../../src/utils/theme';

const SPLITS: { key: WorkoutSplit; label: string }[] = [
  { key: 'push', label: 'Push' },
  { key: 'pull', label: 'Pull' },
  { key: 'legs', label: 'Legs' },
  { key: 'upper', label: 'Upper' },
  { key: 'lower', label: 'Lower' },
  { key: 'full', label: 'Full Body' },
  { key: 'custom', label: 'Custom' },
];

export default function NewWorkoutScreen() {
  const router = useRouter();
  const userId = useUserStore((s) => s.getEffectiveUserId());
  const startSession = useSessionStore((s) => s.startSession);
  const { exercises, getDefaultsForSplit } = useExercises();

  const [step, setStep] = useState(1);
  const [split, setSplit] = useState<WorkoutSplit>('push');
  const [selected, setSelected] = useState<Exercise[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    getDefaultsForSplit(split).then(setSelected);
  }, [split, getDefaultsForSplit]);

  const toggleExercise = (ex: Exercise) => {
    setSelected((prev) => {
      const exists = prev.find((e) => e.id === ex.id);
      if (exists) return prev.filter((e) => e.id !== ex.id);
      return [...prev, ex];
    });
  };

  const filtered =
    search.length > 0
      ? exercises.filter((e) =>
          e.name.toLowerCase().includes(search.toLowerCase())
        )
      : exercises;

  const handleStart = async () => {
    if (selected.length === 0) return;

    const workoutId = uuidv4();
    const now = new Date().toISOString();

    await insertWorkout({
      id: workoutId,
      user_id: userId,
      name: `${split.charAt(0).toUpperCase() + split.slice(1)} Day`,
      split,
      started_at: now,
      finished_at: null,
      duration_seconds: null,
      notes: '',
    });

    const activeExercises = [];
    for (let i = 0; i < selected.length; i++) {
      const weId = uuidv4();
      await insertWorkoutExercise({
        id: weId,
        workout_id: workoutId,
        exercise_id: selected[i].id,
        order_index: i,
      });
      activeExercises.push({
        workoutExerciseId: weId,
        exercise: selected[i],
        sets: [
          { id: uuidv4(), weightKg: 0, reps: 0, isCompleted: false },
          { id: uuidv4(), weightKg: 0, reps: 0, isCompleted: false },
          { id: uuidv4(), weightKg: 0, reps: 0, isCompleted: false },
        ],
      });
    }

    startSession(workoutId, activeExercises);
    router.replace(`/exercise/${selected[0].id}`);
  };

  return (
    <View style={styles.container}>
      {step === 1 ? (
        <>
          <Text style={styles.title}>Pick a split</Text>
          <View style={styles.pills}>
            {SPLITS.map((s) => (
              <Pressable
                key={s.key}
                style={[styles.pill, split === s.key && styles.pillActive]}
                onPress={() => setSplit(s.key)}
              >
                <Text
                  style={[styles.pillText, split === s.key && styles.pillTextActive]}
                >
                  {s.label}
                </Text>
              </Pressable>
            ))}
          </View>
          <Pressable style={styles.nextBtn} onPress={() => setStep(2)}>
            <Text style={styles.nextBtnText}>Next</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={styles.title}>Review exercises</Text>
          <TextInput
            style={styles.search}
            placeholder="Search exercises…"
            value={search}
            onChangeText={setSearch}
          />
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            style={styles.list}
            renderItem={({ item }) => {
              const checked = selected.some((e) => e.id === item.id);
              return (
                <Pressable
                  style={styles.row}
                  onPress={() => toggleExercise(item)}
                >
                  <Text style={styles.rowText}>{item.name}</Text>
                  <Text style={checked ? styles.checked : styles.unchecked}>
                    {checked ? '✓' : '○'}
                  </Text>
                </Pressable>
              );
            }}
          />
          <Pressable
            style={[styles.nextBtn, selected.length === 0 && styles.disabled]}
            onPress={handleStart}
            disabled={selected.length === 0}
          >
            <Text style={styles.nextBtnText}>
              Start Session ({selected.length})
            </Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.warm,
    padding: spacing.screenPadding,
  },
  title: { ...typography.screenHeading, fontSize: 22, marginBottom: 16 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 99,
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: { backgroundColor: colors.button.primary, borderColor: colors.button.primary },
  pillText: { fontWeight: '600', color: colors.text.primary },
  pillTextActive: { color: '#fff' },
  search: {
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  list: { flex: 1, marginBottom: 12 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    marginBottom: 8,
  },
  rowText: { fontWeight: '600' },
  checked: { color: colors.accent.green, fontSize: 18 },
  unchecked: { color: colors.text.secondary, fontSize: 18 },
  nextBtn: {
    backgroundColor: colors.button.primary,
    borderRadius: spacing.buttonRadius,
    padding: 16,
    alignItems: 'center',
  },
  disabled: { opacity: 0.4 },
  nextBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
