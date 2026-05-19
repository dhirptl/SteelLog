import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../utils/theme';
import { formatWeight } from '../utils/weight';

interface Props {
  exerciseName: string;
  weightKg: number;
  reps: number;
  weightUnit?: 'kg' | 'lb';
  onDismiss: () => void;
}

export function PRBanner({
  exerciseName,
  weightKg,
  reps,
  weightUnit = 'kg',
  onDismiss,
}: Props) {
  return (
    <View style={styles.banner}>
      <View style={styles.content}>
        <Text style={styles.title}>New Personal Record!</Text>
        <Text style={styles.detail}>
          {exerciseName} — {formatWeight(weightKg, weightUnit)} × {reps}
        </Text>
      </View>
      <Pressable onPress={onDismiss} hitSlop={12}>
        <Ionicons name="close" size={22} color="#fff" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.button.primary,
    borderRadius: spacing.cardRadius,
    padding: spacing.cardPadding,
    marginBottom: spacing.cardGap,
  },
  content: { flex: 1 },
  title: {
    ...typography.cardTitle,
    color: colors.accent.green,
    marginBottom: 4,
  },
  detail: { color: '#ccc', fontSize: 13 },
});
