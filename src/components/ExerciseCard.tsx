import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Exercise } from '../types';
import { colors, spacing, typography } from '../utils/theme';
import { formatWeight } from '../utils/weight';

interface Props {
  exercise: Exercise;
  lastWeight?: number;
  lastReps?: number;
  weightUnit?: 'kg' | 'lb';
  onPress: () => void;
}

export function ExerciseCard({
  exercise,
  lastWeight,
  lastReps,
  weightUnit = 'kg',
  onPress,
}: Props) {
  return (
    <Pressable style={styles.card} onPress={onPress}>
      {exercise.gif_url ? (
        <Image
          source={{ uri: exercise.gif_url }}
          style={styles.thumb}
          contentFit="cover"
          cachePolicy="disk"
        />
      ) : (
        <View style={[styles.thumb, styles.thumbPlaceholder]}>
          <Text style={styles.thumbText}>{exercise.name.charAt(0)}</Text>
        </View>
      )}
      <View style={styles.info}>
        <Text style={styles.name}>{exercise.name}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{exercise.muscle_primary}</Text>
        </View>
        {lastWeight != null && lastReps != null && (
          <Text style={styles.meta}>
            Last: {formatWeight(lastWeight, weightUnit)} × {lastReps}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.background.card,
    borderRadius: spacing.cardRadius,
    padding: spacing.cardPadding,
    gap: 12,
    marginBottom: spacing.cardGap,
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 12,
  },
  thumbPlaceholder: {
    backgroundColor: colors.background.cool,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbText: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text.primary,
  },
  info: { flex: 1, justifyContent: 'center' },
  name: { ...typography.cardTitle, marginBottom: 4 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.tag.active,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 99,
    marginBottom: 4,
  },
  badgeText: { ...typography.tagText, color: colors.tag.activeText },
  meta: { ...typography.bodyText },
});
