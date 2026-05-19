import { StyleSheet, View } from 'react-native';
import { colors } from '../utils/theme';

interface Props {
  value: number;
  color?: string;
}

export function ProgressBar({ value, color = colors.accent.green }: Props) {
  const clamped = Math.min(1, Math.max(0, value));
  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: `${clamped * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 3 },
});
