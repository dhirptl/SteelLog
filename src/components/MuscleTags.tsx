import { StyleSheet, Text, View } from 'react-native';
import { colors, typography } from '../utils/theme';

interface Props {
  primary: string;
  secondary: string[];
}

export function MuscleTags({ primary, secondary }: Props) {
  return (
    <View style={styles.row}>
      <View style={[styles.tag, styles.tagPrimary]}>
        <Text style={[styles.text, styles.textPrimary]}>{primary}</Text>
      </View>
      {secondary.map((m) => (
        <View key={m} style={[styles.tag, styles.tagSecondary]}>
          <Text style={[styles.text, styles.textSecondary]}>{m}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99 },
  tagPrimary: { backgroundColor: colors.tag.active },
  tagSecondary: { backgroundColor: colors.tag.inactive },
  text: { ...typography.tagText, textTransform: 'capitalize' },
  textPrimary: { color: colors.tag.activeText },
  textSecondary: { color: colors.tag.inactiveText },
});
