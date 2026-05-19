import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ActiveSet } from '../types';
import { colors, spacing, typography } from '../utils/theme';

interface Props {
  set: ActiveSet;
  setIndex: number;
  weightUnit: 'kg' | 'lb';
  invalidFields?: { weight?: boolean; reps?: boolean };
  onChange: (field: 'weightKg' | 'reps', value: number) => void;
  onComplete: () => void;
}

export function SetRow({
  set,
  setIndex,
  weightUnit,
  invalidFields,
  onChange,
  onComplete,
}: Props) {
  const displayWeight =
    weightUnit === 'lb'
      ? Math.round(set.weightKg * 2.20462 * 10) / 10
      : set.weightKg;

  return (
    <View style={styles.row}>
      <View style={styles.pill}>
        <Text style={styles.pillText}>{setIndex + 1}</Text>
      </View>
      <TextInput
        style={[styles.input, invalidFields?.weight && styles.inputError]}
        keyboardType="decimal-pad"
        value={displayWeight ? String(displayWeight) : ''}
        placeholder="0"
        onChangeText={(t) => {
          const v = parseFloat(t) || 0;
          onChange('weightKg', weightUnit === 'lb' ? v / 2.20462 : v);
        }}
      />
      <Text style={styles.times}>×</Text>
      <TextInput
        style={[styles.input, invalidFields?.reps && styles.inputError]}
        keyboardType="number-pad"
        value={set.reps ? String(set.reps) : ''}
        placeholder="0"
        onChangeText={(t) => onChange('reps', parseInt(t, 10) || 0)}
      />
      <Pressable
        style={[styles.check, set.isCompleted && styles.checkDone]}
        onPress={onComplete}
      >
        <Ionicons
          name={set.isCompleted ? 'checkmark' : 'checkmark-outline'}
          size={20}
          color={set.isCompleted ? '#fff' : colors.text.secondary}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  pill: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background.warm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: { ...typography.tagText, color: colors.text.primary },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
    backgroundColor: colors.background.card,
  },
  inputError: { borderColor: colors.accent.red, borderWidth: 2 },
  times: { ...typography.bodyText, fontSize: 16 },
  check: {
    width: spacing.iconButtonSize,
    height: spacing.iconButtonSize,
    borderRadius: spacing.iconButtonSize / 2,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDone: {
    backgroundColor: colors.accent.green,
    borderColor: colors.accent.green,
  },
});
