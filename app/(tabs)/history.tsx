import { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  getRecentWorkouts,
  deleteWorkout,
  getWorkoutExercises,
} from '../../src/db/queries/workouts';
import { getSetsForExercise } from '../../src/db/queries/sets';
import { getExerciseById } from '../../src/db/queries/exercises';
import type { WorkoutSummary } from '../../src/types';
import { useUserStore } from '../../src/store/userStore';
import { useUIStore } from '../../src/store/uiStore';
import { formatMonthYear } from '../../src/utils/dateHelpers';
import { colors, spacing, typography } from '../../src/utils/theme';

export default function HistoryScreen() {
  const userId = useUserStore((s) => s.getEffectiveUserId());
  const filterDate = useUIStore((s) => s.selectedCalendarDate);
  const [workouts, setWorkouts] = useState<WorkoutSummary[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    let data = await getRecentWorkouts(userId);
    if (filterDate) {
      data = data.filter((w) => w.started_at.startsWith(filterDate));
    }
    setWorkouts(data);
  }, [userId, filterDate]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const sections = useMemo(() => {
    const map = new Map<string, WorkoutSummary[]>();
    for (const w of workouts) {
      const key = formatMonthYear(w.started_at);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(w);
    }
    return Array.from(map.entries()).map(([title, data]) => ({ title, data }));
  }, [workouts]);

  const toggleExpand = async (id: string) => {
    if (expanded === id) {
      setExpanded(null);
      return;
    }
    setExpanded(id);
    if (details[id]) return;

    const wes = await getWorkoutExercises(id);
    const lines: string[] = [];
    for (const we of wes) {
      const ex = await getExerciseById(we.exercise_id);
      const sets = await getSetsForExercise(we.id);
      const setStr = sets
        .filter((s) => s.is_completed)
        .map((s) => `${s.reps}×${s.weight_kg}kg`)
        .join(', ');
      lines.push(`${ex?.name ?? we.exercise_id}: ${setStr || 'no sets'}`);
    }
    setDetails((d) => ({ ...d, [id]: lines.join('\n') }));
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete workout?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteWorkout(id);
          load();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>History</Text>
      {filterDate && (
        <Text style={styles.filter}>Filtered: {filterDate}</Text>
      )}
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled
        contentContainerStyle={styles.list}
        renderSectionHeader={({ section: { title } }) => (
          <Text style={styles.sectionHeader}>{title}</Text>
        )}
        renderItem={({ item }) => (
          <Pressable
            style={styles.row}
            onPress={() => toggleExpand(item.id)}
            onLongPress={() => handleDelete(item.id)}
          >
            <View style={styles.rowTop}>
              <Text style={styles.date}>
                {new Date(item.started_at).toLocaleDateString()}
              </Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.split}</Text>
              </View>
            </View>
            <Text style={styles.meta}>
              {item.exercise_count} exercises ·{' '}
              {item.duration_seconds
                ? `${Math.round(item.duration_seconds / 60)} min`
                : '—'}{' '}
              · {Math.round(item.total_volume)} kg vol
            </Text>
            {expanded === item.id && details[item.id] && (
              <Text style={styles.detail}>{details[item.id]}</Text>
            )}
          </Pressable>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>No workouts yet. Start training!</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background.warm },
  heading: {
    ...typography.screenHeading,
    padding: spacing.screenPadding,
    paddingBottom: 0,
  },
  filter: {
    ...typography.bodyText,
    paddingHorizontal: spacing.screenPadding,
    marginBottom: 8,
  },
  list: { padding: spacing.screenPadding },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text.secondary,
    marginTop: 16,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  row: {
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: spacing.cardPadding,
    marginBottom: spacing.cardGap,
  },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  date: { fontWeight: '700', fontSize: 16 },
  badge: {
    backgroundColor: colors.tag.inactive,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  badgeText: {
    ...typography.tagText,
    color: colors.tag.inactiveText,
    textTransform: 'capitalize',
  },
  meta: { ...typography.bodyText },
  detail: {
    marginTop: 12,
    fontSize: 12,
    color: colors.text.primary,
    lineHeight: 20,
  },
  empty: { ...typography.bodyText, textAlign: 'center', marginTop: 40 },
});
