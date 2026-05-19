import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../utils/theme';

interface Props {
  seconds: number;
  isRunning: boolean;
  onStart: () => void;
  onReset: () => void;
}

export function RestTimer({ seconds, isRunning, onStart, onReset }: Props) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return (
    <View style={styles.card}>
      <Text style={styles.label}>Rest Timer</Text>
      <Text style={styles.time}>
        {mins}:{secs.toString().padStart(2, '0')}
      </Text>
      <View style={styles.actions}>
        <Pressable style={styles.btn} onPress={onStart}>
          <Text style={styles.btnText}>{isRunning ? 'Running' : 'Start'}</Text>
        </Pressable>
        <Pressable style={[styles.btn, styles.btnOutline]} onPress={onReset}>
          <Text style={[styles.btnText, styles.btnOutlineText]}>Reset</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.button.primary,
    borderRadius: spacing.cardRadius,
    padding: spacing.cardPadding,
    alignItems: 'center',
    marginVertical: spacing.cardGap,
  },
  label: { color: '#888', fontSize: 12, marginBottom: 4 },
  time: {
    fontSize: 40,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  actions: { flexDirection: 'row', gap: 12 },
  btn: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: spacing.buttonRadius,
    backgroundColor: colors.accent.green,
  },
  btnOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#666',
  },
  btnText: { ...typography.tagText, color: '#fff', fontSize: 14 },
  btnOutlineText: { color: '#ccc' },
});
