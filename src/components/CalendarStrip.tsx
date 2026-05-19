import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { DayStatus } from '../types';
import { colors, spacing, typography } from '../utils/theme';

interface Props {
  days: DayStatus[];
  onDayPress: (date: string) => void;
}

export function CalendarStrip({ days, onDayPress }: Props) {
  return (
    <View style={styles.row}>
      {days.map((day) => {
        const d = new Date(day.date + 'T12:00:00');
        const label = d.toLocaleDateString('en-US', { weekday: 'narrow' });
        const isToday = day.state === 'today';
        const isTrained = day.state === 'trained';

        return (
          <Pressable
            key={day.date}
            style={[styles.pill, isToday && styles.pillToday]}
            onPress={() => onDayPress(day.date)}
          >
            <Text style={[styles.dayLabel, isToday && styles.textOnDark]}>{label}</Text>
            <View
              style={[
                styles.dot,
                isTrained && styles.dotTrained,
                day.state === 'rest' && styles.dotRest,
                isToday && styles.dotToday,
              ]}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  pill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.background.card,
  },
  pillToday: {
    backgroundColor: colors.button.primary,
  },
  dayLabel: {
    ...typography.tagText,
    color: colors.text.secondary,
    marginBottom: 6,
  },
  textOnDark: {
    color: '#FFFFFF',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  dotTrained: {
    backgroundColor: colors.accent.green,
  },
  dotRest: {
    backgroundColor: colors.accent.red,
  },
  dotToday: {
    backgroundColor: colors.accent.green,
  },
});
