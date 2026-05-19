import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useProgressData } from '../../src/hooks/useProgressData';
import { useBodyStats } from '../../src/hooks/useBodyStats';
import { useUserStore } from '../../src/store/userStore';
import { colors, spacing, typography } from '../../src/utils/theme';
import { formatWeight } from '../../src/utils/weight';

function SimpleBarChart({
  data,
  highlightIndex,
}: {
  data: { label: string; value: number }[];
  highlightIndex?: number;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <View style={chartStyles.wrap}>
      {data.map((d, i) => (
        <View key={d.label} style={chartStyles.barCol}>
          <View
            style={[
              chartStyles.bar,
              {
                height: `${(d.value / max) * 100}%`,
                backgroundColor:
                  i === highlightIndex ? colors.accent.green : colors.border,
              },
            ]}
          />
          <Text style={chartStyles.label}>{d.label.slice(-2)}</Text>
        </View>
      ))}
    </View>
  );
}

function SimpleLineChart({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  return (
    <View style={chartStyles.lineWrap}>
      {values.map((v, i) => (
        <View
          key={i}
          style={[
            chartStyles.lineDot,
            {
              left: `${(i / (values.length - 1)) * 100}%`,
              bottom: `${((v - min) / range) * 80}%`,
            },
          ]}
        />
      ))}
    </View>
  );
}

const chartStyles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 120,
    gap: 6,
  },
  barCol: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end' },
  bar: { width: '80%', minHeight: 4, borderRadius: 4 },
  label: { fontSize: 10, color: colors.text.secondary, marginTop: 4 },
  lineWrap: { height: 100, position: 'relative', marginVertical: 8 },
  lineDot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent.blue,
    marginLeft: -4,
  },
});

export default function ProgressScreen() {
  const weightUnit = useUserStore((s) => s.weightUnit);
  const {
    recentPR,
    loggedExercises,
    strengthData,
    weeklyBars,
    selectExercise,
    selectedExerciseId,
    todayStr,
  } = useProgressData();
  const { latest, bmi, trend, logWeight, history } = useBodyStats();

  const [showLog, setShowLog] = useState(false);
  const [weightInput, setWeightInput] = useState('');

  const weeklyChartData = weeklyBars.map((d) => ({
    label: d.date,
    value: d.volume,
  }));
  const highlightIdx = weeklyBars.findIndex((d) => d.date === todayStr);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <Text style={styles.heading}>Progress</Text>

      {recentPR && (
        <View style={styles.prCard}>
          <Text style={styles.prTitle}>Latest PR</Text>
          <Text style={styles.prDetail}>
            {recentPR.exercise_name} —{' '}
            {formatWeight(recentPR.weight_kg, weightUnit)} × {recentPR.reps}
          </Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>Strength (est. 1RM)</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.picker}>
        {(loggedExercises.length > 0
          ? loggedExercises
          : [{ id: '0001', name: 'Bench Press' }]
        ).map((ex) => (
          <Pressable
            key={ex.id}
            style={[styles.chip, selectedExerciseId === ex.id && styles.chipActive]}
            onPress={() => selectExercise(ex.id)}
          >
            <Text
              style={[
                styles.chipText,
                selectedExerciseId === ex.id && styles.chipTextActive,
              ]}
            >
              {ex.name}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {strengthData.length > 0 && (
        <View style={styles.chartCard}>
          <SimpleLineChart values={strengthData.map((d) => d.oneRm)} />
        </View>
      )}

      <Text style={styles.sectionTitle}>Weekly Volume</Text>
      <View style={styles.chartCard}>
        <SimpleBarChart data={weeklyChartData} highlightIndex={highlightIdx} />
      </View>

      <View style={styles.bodyCard}>
        <Text style={styles.sectionTitle}>Body Stats</Text>
        {latest ? (
          <>
            <Text style={styles.statLine}>
              Weight: {formatWeight(latest.weight_kg, weightUnit)}
            </Text>
            <Text style={styles.statLine}>Height: {latest.height_cm} cm</Text>
            {bmi != null && <Text style={styles.statLine}>BMI: {bmi}</Text>}
            <Text style={styles.statLine}>
              Trend (30d): {trend > 0 ? '↑' : trend < 0 ? '↓' : '→'}{' '}
              {formatWeight(Math.abs(trend), weightUnit)}
            </Text>
          </>
        ) : (
          <Text style={styles.empty}>Log your weight to track trends</Text>
        )}
        <Pressable style={styles.logBtn} onPress={() => setShowLog(true)}>
          <Text style={styles.logBtnText}>Log Weight</Text>
        </Pressable>
      </View>

      {history.length > 1 && (
        <>
          <Text style={styles.sectionTitle}>Weight Trend (90d)</Text>
          <View style={styles.chartCard}>
            <SimpleLineChart values={history.map((h) => h.weight_kg)} />
          </View>
        </>
      )}

      <Modal visible={showLog} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Log Weight</Text>
            <TextInput
              style={styles.input}
              placeholder={`Weight (${weightUnit})`}
              keyboardType="decimal-pad"
              value={weightInput}
              onChangeText={setWeightInput}
            />
            <Pressable
              style={styles.logBtn}
              onPress={async () => {
                const v = parseFloat(weightInput);
                if (v > 0) {
                  const kg = weightUnit === 'lb' ? v / 2.20462 : v;
                  await logWeight(kg, latest?.height_cm ?? 175);
                  setShowLog(false);
                  setWeightInput('');
                }
              }}
            >
              <Text style={styles.logBtnText}>Save</Text>
            </Pressable>
            <Pressable onPress={() => setShowLog(false)}>
              <Text style={styles.cancel}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background.green },
  scroll: { padding: spacing.screenPadding, paddingBottom: 40 },
  heading: { ...typography.screenHeading, marginBottom: spacing.cardGap },
  prCard: {
    backgroundColor: colors.button.primary,
    borderRadius: spacing.cardRadius,
    padding: spacing.cardPadding,
    marginBottom: spacing.cardGap,
  },
  prTitle: { color: colors.accent.green, fontWeight: '700', marginBottom: 4 },
  prDetail: { color: '#ccc', fontSize: 14 },
  sectionTitle: { ...typography.cardTitle, marginTop: 16, marginBottom: 8 },
  picker: { marginBottom: 12, maxHeight: 40 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 99,
    backgroundColor: colors.background.card,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.button.primary, borderColor: colors.button.primary },
  chipText: { fontSize: 12, fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  chartCard: {
    backgroundColor: colors.background.card,
    borderRadius: spacing.cardRadius,
    padding: 12,
    marginBottom: spacing.cardGap,
    minHeight: 140,
  },
  bodyCard: {
    backgroundColor: colors.background.card,
    borderRadius: spacing.cardRadius,
    padding: spacing.cardPadding,
    marginTop: 8,
  },
  statLine: { fontSize: 15, marginBottom: 6, color: colors.text.primary },
  empty: { ...typography.bodyText, marginBottom: 12 },
  logBtn: {
    backgroundColor: colors.button.primary,
    borderRadius: spacing.buttonRadius,
    padding: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  logBtnText: { color: '#fff', fontWeight: '700' },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: colors.background.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
  },
  modalTitle: { ...typography.cardTitle, fontSize: 18, marginBottom: 16 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    fontSize: 16,
  },
  cancel: { textAlign: 'center', marginTop: 12, color: colors.text.secondary },
});
