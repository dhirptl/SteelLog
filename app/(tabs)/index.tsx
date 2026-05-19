import { useCallback } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { CalendarStrip } from '../../src/components/CalendarStrip';
import { ProgressBar } from '../../src/components/ProgressBar';
import { StatCard } from '../../src/components/StatCard';
import { useWorkout } from '../../src/hooks/useWorkout';
import { useSessionStore } from '../../src/store/sessionStore';
import { useUserStore } from '../../src/store/userStore';
import { useUIStore } from '../../src/store/uiStore';
import { greetingForHour } from '../../src/utils/dateHelpers';
import { colors, spacing, typography } from '../../src/utils/theme';
import { getWorkoutExercises } from '../../src/db/queries/workouts';

export default function TodayScreen() {
  const router = useRouter();
  const name = useUserStore((s) => s.name);
  const streak = useUserStore((s) => s.streak);
  const sessionSummary = useUIStore((s) => s.sessionSummary);
  const setSessionSummary = useUIStore((s) => s.setSessionSummary);
  const setSelectedDate = useUIStore((s) => s.setSelectedCalendarDate);
  const sessionWorkoutId = useSessionStore((s) => s.workoutId);
  const sessionExercises = useSessionStore((s) => s.exercises);

  const { todayWorkout, weeklyVolume, prsThisWeek, calendarDays, refresh } =
    useWorkout();

  useFocusEffect(
    useCallback(() => {
      refresh();
      if (sessionSummary) {
        const t = setTimeout(() => setSessionSummary(null), 4000);
        return () => clearTimeout(t);
      }
    }, [refresh, sessionSummary, setSessionSummary])
  );

  const hour = new Date().getHours();
  const isActive = !!sessionWorkoutId;
  const isCompleted = todayWorkout?.finished_at != null;
  const isInProgress = todayWorkout && !todayWorkout.finished_at;

  const handleStartOrResume = async () => {
    if (isActive && sessionExercises.length > 0) {
      const next = sessionExercises.find(
        (e) => !e.sets.every((s) => s.isCompleted)
      );
      router.push(`/exercise/${next?.exercise.id ?? sessionExercises[0].exercise.id}`);
      return;
    }

    if (todayWorkout && !todayWorkout.finished_at) {
      const wes = await getWorkoutExercises(todayWorkout.id);
      if (wes.length > 0) {
        router.push(`/exercise/${wes[0].exercise_id}`);
        return;
      }
    }

    router.push('/workout/new');
  };

  const completedSets = sessionExercises.reduce(
    (acc, e) => acc + e.sets.filter((s) => s.isCompleted).length,
    0
  );
  const totalSets = sessionExercises.reduce((acc, e) => acc + e.sets.length, 0);
  const progress = totalSets > 0 ? completedSets / totalSets : 0;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.greeting}>
          {greetingForHour(hour)}, {name}!
        </Text>

        {sessionSummary ? (
          <View style={styles.summaryBanner}>
            <Text style={styles.summaryText}>{sessionSummary}</Text>
          </View>
        ) : null}

        <CalendarStrip
          days={calendarDays}
          onDayPress={(date) => {
            setSelectedDate(date);
            router.push('/(tabs)/history');
          }}
        />

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {todayWorkout?.name ?? "Today's Workout"}
          </Text>
          {todayWorkout && (
            <Text style={styles.cardMeta}>
              {todayWorkout.split.toUpperCase()} split
            </Text>
          )}
          {isActive && totalSets > 0 && (
            <View style={styles.progressWrap}>
              <ProgressBar value={progress} />
              <Text style={styles.progressLabel}>
                {completedSets}/{totalSets} sets
              </Text>
            </View>
          )}
          {isCompleted && (
            <Text style={styles.completedLabel}>Completed today</Text>
          )}
        </View>

        <View style={styles.statsRow}>
          <StatCard label="Streak" value={streak} unit="days" />
          <StatCard label="PRs" value={prsThisWeek} unit="week" />
          <StatCard
            label="Volume"
            value={Math.round(weeklyVolume / 1000)}
            unit="k kg"
          />
        </View>

        {!isCompleted && (
          <Pressable style={styles.cta} onPress={handleStartOrResume}>
            <Text style={styles.ctaText}>
              {isActive || isInProgress ? 'Resume Workout' : 'Start Workout'}
            </Text>
          </Pressable>
        )}
      </ScrollView>

      <Pressable style={styles.fab} onPress={() => router.push('/workout/new')}>
        <Ionicons name="add" size={28} color="#fff" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background.warm },
  scroll: { padding: spacing.screenPadding, paddingBottom: 100 },
  greeting: { ...typography.screenHeading, marginBottom: spacing.cardGap },
  summaryBanner: {
    backgroundColor: colors.accent.green,
    borderRadius: 12,
    padding: 12,
    marginBottom: spacing.cardGap,
  },
  summaryText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  card: {
    backgroundColor: colors.background.card,
    borderRadius: spacing.cardRadius,
    padding: spacing.cardPadding,
    marginTop: spacing.cardGap,
    marginBottom: spacing.cardGap,
  },
  cardTitle: { ...typography.cardTitle, fontSize: 18, marginBottom: 4 },
  cardMeta: { ...typography.bodyText, marginBottom: 12 },
  progressWrap: { marginTop: 8 },
  progressLabel: { ...typography.bodyText, marginTop: 6, fontSize: 11 },
  completedLabel: {
    color: colors.accent.green,
    fontWeight: '700',
    marginTop: 8,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.cardGap,
    marginBottom: spacing.cardGap,
  },
  cta: {
    backgroundColor: colors.button.primary,
    borderRadius: spacing.buttonRadius,
    padding: 18,
    alignItems: 'center',
  },
  ctaText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  fab: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
    width: spacing.fabSize,
    height: spacing.fabSize,
    borderRadius: spacing.fabSize / 2,
    backgroundColor: colors.button.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
});
