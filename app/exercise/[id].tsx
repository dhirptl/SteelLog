import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { v4 as uuidv4 } from 'uuid';
import { MuscleTags } from '../../src/components/MuscleTags';
import { PRBanner } from '../../src/components/PRBanner';
import { RestTimer } from '../../src/components/RestTimer';
import { SetRow } from '../../src/components/SetRow';
import { getExercise } from '../../src/services/exerciseAPI';
import { getLastSessionSets, insertSet } from '../../src/db/queries/sets';
import { finishWorkout } from '../../src/db/queries/workouts';
import { checkAndSavePR } from '../../src/db/queries/personalRecords';
import { useSessionStore } from '../../src/store/sessionStore';
import { useUserStore } from '../../src/store/userStore';
import { useUIStore } from '../../src/store/uiStore';
import { computeOverloadSuggestion } from '../../src/utils/overloadSuggestion';
import { formatWeight } from '../../src/utils/weight';
import { syncPendingData } from '../../src/services/syncService';
import type { Exercise } from '../../src/types';
import { colors, spacing, typography } from '../../src/utils/theme';

export default function ExerciseLoggerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const userId = useUserStore((s) => s.getEffectiveUserId());
  const weightUnit = useUserStore((s) => s.weightUnit);
  const restDefault = useUserStore((s) => s.restTimerDefault);

  const exercises = useSessionStore((s) => s.exercises);
  const currentIndex = useSessionStore((s) => s.currentExerciseIndex);
  const workoutId = useSessionStore((s) => s.workoutId);
  const startedAt = useSessionStore((s) => s.startedAt);
  const updateSet = useSessionStore((s) => s.updateSet);
  const addSet = useSessionStore((s) => s.addSet);
  const completeSet = useSessionStore((s) => s.completeSet);
  const nextExercise = useSessionStore((s) => s.nextExercise);
  const endSession = useSessionStore((s) => s.endSession);

  const restSeconds = useUIStore((s) => s.restTimerSeconds);
  const restRunning = useUIStore((s) => s.restTimerRunning);
  const overloadDismissed = useUIStore((s) => s.overloadDismissed);
  const prBannerId = useUIStore((s) => s.prBannerExerciseId);
  const setRestTimer = useUIStore((s) => s.setRestTimer);
  const startRestTimer = useUIStore((s) => s.startRestTimer);
  const resetRestTimer = useUIStore((s) => s.resetRestTimer);
  const dismissOverload = useUIStore((s) => s.dismissOverload);
  const clearPRBanner = useUIStore((s) => s.clearPRBanner);
  const setSessionSummary = useUIStore((s) => s.setSessionSummary);

  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [lastPerf, setLastPerf] = useState('');
  const [overload, setOverload] = useState<string | null>(null);
  const [gifModal, setGifModal] = useState(false);
  const [invalid, setInvalid] = useState<{ weight?: boolean; reps?: boolean }>({});
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const exIdx = exercises.findIndex((e) => e.exercise.id === id);
  const activeEx = exIdx >= 0 ? exercises[exIdx] : null;
  const isLast = exIdx >= 0 && exIdx === exercises.length - 1;

  useEffect(() => {
    if (!id) return;
    (async () => {
      const ex = await getExercise(id);
      setExercise(ex);
      const lastSets = await getLastSessionSets(userId, id);
      if (lastSets.length > 0) {
        const max = lastSets.reduce((a, s) =>
          s.weight_kg > a.weight_kg ? s : a
        );
        setLastPerf(
          `Last session: ${lastSets.length} × ${max.reps} @ ${formatWeight(max.weight_kg, weightUnit)}`
        );
        const suggestion = computeOverloadSuggestion(lastSets);
        if (suggestion && suggestion.deltaKg > 0) {
          setOverload(
            `Try ${formatWeight(suggestion.suggestedWeightKg, weightUnit)} today (+${formatWeight(suggestion.deltaKg, weightUnit)})`
          );
        }
      }
    })();
  }, [id, userId, weightUnit]);

  useEffect(() => {
    if (restRunning) {
      intervalRef.current = setInterval(() => {
        const current = useUIStore.getState().restTimerSeconds;
        if (current <= 1) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          useUIStore.getState().stopRestTimer();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else {
          setRestTimer(current - 1);
        }
      }, 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [restRunning, setRestTimer]);

  const handleCompleteSet = useCallback(
    async (setIdx: number) => {
      if (!activeEx) return;
      const s = activeEx.sets[setIdx];
      if (s.weightKg <= 0 || s.reps <= 0) {
        setInvalid({
          weight: s.weightKg <= 0,
          reps: s.reps <= 0,
        });
        return;
      }
      setInvalid({});

      completeSet(exIdx, setIdx);
      await insertSet({
        id: s.id.startsWith('temp-') ? uuidv4() : s.id,
        workout_exercise_id: activeEx.workoutExerciseId,
        set_number: setIdx + 1,
        weight_kg: s.weightKg,
        reps: s.reps,
        is_completed: true,
        logged_at: new Date().toISOString(),
      });

      await checkAndSavePR(userId, activeEx.exercise.id, s.weightKg, s.reps);
      setRestTimer(restDefault);
      startRestTimer();
    },
    [activeEx, exIdx, completeSet, userId, restDefault, setRestTimer, startRestTimer]
  );

  const handleNext = async () => {
    if (isLast) {
      if (!workoutId || !startedAt) return;
      const finishedAt = new Date().toISOString();
      const duration = Math.floor(
        (new Date(finishedAt).getTime() - new Date(startedAt).getTime()) / 1000
      );
      await finishWorkout(workoutId, finishedAt, duration);
      await syncPendingData(userId);

      const totalVol = exercises.reduce(
        (acc, e) =>
          acc +
          e.sets
            .filter((s) => s.isCompleted)
            .reduce((a, s) => a + s.weightKg * s.reps, 0),
        0
      );

      setSessionSummary(
        `Workout complete! ${exercises.length} exercises, ${Math.round(totalVol)} kg total volume`
      );
      endSession();
      router.replace('/(tabs)');
    } else {
      nextExercise();
      const next = exercises[exIdx + 1];
      router.replace(`/exercise/${next.exercise.id}`);
    }
  };

  if (!exercise || !activeEx) {
    return (
      <View style={styles.loading}>
        <Text>Loading…</Text>
      </View>
    );
  }

  const showPR = prBannerId === exercise.id;
  const latestPRSet = activeEx.sets.find((s) => s.isCompleted);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Pressable style={styles.back} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color="#fff" />
        </Pressable>

        <Text style={styles.name}>{exercise.name}</Text>

        <Pressable onPress={() => setGifModal(true)}>
          {exercise.gif_url ? (
            <Image
              source={{ uri: exercise.gif_url }}
              style={styles.gif}
              contentFit="contain"
              cachePolicy="disk"
            />
          ) : (
            <View style={[styles.gif, styles.gifPlaceholder]}>
              <Text style={styles.placeholderText}>No GIF available</Text>
            </View>
          )}
        </Pressable>

        <MuscleTags
          primary={exercise.muscle_primary}
          secondary={exercise.muscles_secondary}
        />

        {lastPerf ? <Text style={styles.lastPerf}>{lastPerf}</Text> : null}

        {overload && !overloadDismissed && (
          <View style={styles.overload}>
            <Text style={styles.overloadText}>{overload}</Text>
            <Pressable onPress={dismissOverload}>
              <Ionicons name="close" size={18} color="#fff" />
            </Pressable>
          </View>
        )}

        {showPR && latestPRSet && (
          <PRBanner
            exerciseName={exercise.name}
            weightKg={latestPRSet.weightKg}
            reps={latestPRSet.reps}
            weightUnit={weightUnit}
            onDismiss={clearPRBanner}
          />
        )}

        {activeEx.sets.map((set, idx) => (
          <SetRow
            key={set.id}
            set={set}
            setIndex={idx}
            weightUnit={weightUnit}
            invalidFields={invalid}
            onChange={(field, value) => updateSet(exIdx, idx, { [field]: value })}
            onComplete={() => handleCompleteSet(idx)}
          />
        ))}

        <Pressable style={styles.addSet} onPress={() => addSet(exIdx)}>
          <Text style={styles.addSetText}>+ Add Set</Text>
        </Pressable>

        <RestTimer
          seconds={restSeconds}
          isRunning={restRunning}
          onStart={startRestTimer}
          onReset={() => resetRestTimer(restDefault)}
        />
      </ScrollView>

      <Pressable style={styles.nextBtn} onPress={handleNext}>
        <Text style={styles.nextBtnText}>
          {isLast ? 'Finish Workout' : 'Next Exercise'}
        </Text>
      </Pressable>

      <Modal visible={gifModal} animationType="fade" transparent>
        <View style={styles.modalBg}>
          <Pressable style={styles.modalClose} onPress={() => setGifModal(false)}>
            <Ionicons name="close" size={28} color="#fff" />
          </Pressable>
          {exercise.gif_url && (
            <Image
              source={{ uri: exercise.gif_url }}
              style={styles.modalGif}
              contentFit="contain"
            />
          )}
          <Text style={styles.instructions}>{exercise.instructions || 'No instructions'}</Text>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background.cool },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: spacing.screenPadding, paddingBottom: 100 },
  back: {
    width: spacing.iconButtonSize,
    height: spacing.iconButtonSize,
    borderRadius: spacing.iconButtonSize / 2,
    backgroundColor: colors.button.navDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  name: { ...typography.screenHeading, marginBottom: 12 },
  gif: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 16,
    marginBottom: 12,
    backgroundColor: colors.background.card,
  },
  gifPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  placeholderText: { color: colors.text.secondary },
  lastPerf: { ...typography.bodyText, marginVertical: 8 },
  overload: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.accent.green,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    gap: 8,
  },
  overloadText: { flex: 1, color: '#fff', fontWeight: '600', fontSize: 13 },
  addSet: {
    borderWidth: 2,
    borderColor: colors.button.primary,
    borderRadius: spacing.buttonRadius,
    padding: 14,
    alignItems: 'center',
    marginBottom: 8,
  },
  addSetText: { fontWeight: '700', color: colors.button.primary },
  nextBtn: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.button.primary,
    padding: 18,
    alignItems: 'center',
  },
  nextBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    padding: 20,
  },
  modalClose: { alignSelf: 'flex-end', marginBottom: 12 },
  modalGif: { width: '100%', height: 300 },
  instructions: { color: '#ccc', marginTop: 16, fontSize: 14, lineHeight: 22 },
});
