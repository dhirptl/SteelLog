import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../utils/theme';

interface Props {
  label: string;
  value: string | number;
  unit?: string;
}

export function StatCard({ label, value, unit }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.value}>
        {value}
        {unit ? <Text style={styles.unit}> {unit}</Text> : null}
      </Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
  },
  value: { ...typography.statValue, marginBottom: 4 },
  unit: { fontSize: 12, fontWeight: '400', color: colors.text.secondary },
  label: { ...typography.bodyText, fontSize: 11, textAlign: 'center' },
});
