import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase, isSupabaseConfigured } from '../../src/services/supabase';
import {
  cancelReminders,
  requestPermissions,
  scheduleDailyReminder,
} from '../../src/services/notificationService';
import { useUserStore } from '../../src/store/userStore';
import { useSessionStore } from '../../src/store/sessionStore';
import { colors, spacing, typography } from '../../src/utils/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const name = useUserStore((s) => s.name);
  const email = useUserStore((s) => s.email);
  const weightUnit = useUserStore((s) => s.weightUnit);
  const restDefault = useUserStore((s) => s.restTimerDefault);
  const reminderEnabled = useUserStore((s) => s.reminderEnabled);
  const reminderTime = useUserStore((s) => s.reminderTime);
  const setWeightUnit = useUserStore((s) => s.setWeightUnit);
  const setRestTimerDefault = useUserStore((s) => s.setRestTimerDefault);
  const setReminder = useUserStore((s) => s.setReminder);
  const clearUser = useUserStore((s) => s.clearUser);
  const endSession = useSessionStore((s) => s.endSession);

  const [hour, minute] = reminderTime.split(':').map(Number);
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleReminderToggle = async (enabled: boolean) => {
    if (enabled) {
      const granted = await requestPermissions();
      if (!granted) {
        Alert.alert('Permission required', 'Enable notifications in Settings.');
        return;
      }
      await scheduleDailyReminder(hour, minute);
    } else {
      await cancelReminders();
    }
    setReminder(enabled, reminderTime);
  };

  const handleSignOut = async () => {
    endSession();
    clearUser();
    if (supabase) {
      await supabase.auth.signOut();
    }
    if (isSupabaseConfigured) {
      router.replace('/auth/login');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <View style={styles.avatar}>
        <Text style={styles.initials}>{initials}</Text>
      </View>
      <Text style={styles.name}>{name}</Text>
      {email ? <Text style={styles.email}>{email}</Text> : null}

      <View style={styles.section}>
        <Text style={styles.label}>Weight unit</Text>
        <View style={styles.row}>
          <Pressable
            style={[styles.unitBtn, weightUnit === 'kg' && styles.unitActive]}
            onPress={() => setWeightUnit('kg')}
          >
            <Text style={weightUnit === 'kg' ? styles.unitTextActive : styles.unitText}>
              kg
            </Text>
          </Pressable>
          <Pressable
            style={[styles.unitBtn, weightUnit === 'lb' && styles.unitActive]}
            onPress={() => setWeightUnit('lb')}
          >
            <Text style={weightUnit === 'lb' ? styles.unitTextActive : styles.unitText}>
              lb
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Rest timer default: {restDefault}s</Text>
        <View style={styles.row}>
          <Pressable
            style={styles.unitBtn}
            onPress={() => setRestTimerDefault(Math.max(60, restDefault - 15))}
          >
            <Text style={styles.unitText}>−15s</Text>
          </Pressable>
          <Pressable
            style={styles.unitBtn}
            onPress={() => setRestTimerDefault(Math.min(180, restDefault + 15))}
          >
            <Text style={styles.unitText}>+15s</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>Workout reminder</Text>
          <Switch
            value={reminderEnabled}
            onValueChange={handleReminderToggle}
            trackColor={{ true: colors.accent.green }}
          />
        </View>
        {reminderEnabled && (
          <Text style={styles.hint}>Daily at {reminderTime}</Text>
        )}
      </View>

      {isSupabaseConfigured && (
        <Pressable style={styles.signOut} onPress={handleSignOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      )}

      {!isSupabaseConfigured && (
        <Text style={styles.devNote}>
          Running in local dev mode. Add Supabase keys to .env to enable cloud sync and auth.
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background.warm },
  scroll: { padding: spacing.screenPadding, alignItems: 'center', paddingBottom: 40 },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.button.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    marginBottom: 12,
  },
  initials: { color: '#fff', fontSize: 28, fontWeight: '800' },
  name: { ...typography.screenHeading, fontSize: 22 },
  email: { ...typography.bodyText, marginBottom: 24 },
  section: {
    width: '100%',
    backgroundColor: colors.background.card,
    borderRadius: spacing.cardRadius,
    padding: spacing.cardPadding,
    marginBottom: spacing.cardGap,
  },
  label: { ...typography.cardTitle, marginBottom: 12 },
  row: { flexDirection: 'row', gap: 12 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  unitBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  unitActive: { backgroundColor: colors.button.primary, borderColor: colors.button.primary },
  unitText: { fontWeight: '600' },
  unitTextActive: { color: '#fff', fontWeight: '700' },
  hint: { ...typography.bodyText, marginTop: 8 },
  signOut: {
    width: '100%',
    padding: 16,
    borderRadius: spacing.buttonRadius,
    borderWidth: 2,
    borderColor: colors.accent.red,
    alignItems: 'center',
    marginTop: 16,
  },
  signOutText: { color: colors.accent.red, fontWeight: '700' },
  devNote: {
    ...typography.bodyText,
    textAlign: 'center',
    marginTop: 24,
    lineHeight: 20,
  },
});
