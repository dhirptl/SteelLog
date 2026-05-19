import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import NetInfo from '@react-native-community/netinfo';
import { initDb } from '../src/db/index';
import { isSupabaseConfigured, getSession, onAuthStateChange } from '../src/services/supabase';
import { syncPendingData } from '../src/services/syncService';
import { useUserStore } from '../src/store/userStore';
import { LOCAL_DEV_USER_ID } from '../src/constants';
import { colors } from '../src/utils/theme';

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(!isSupabaseConfigured);
  const setUser = useUserStore((s) => s.setUser);
  const getEffectiveUserId = useUserStore((s) => s.getEffectiveUserId);
  const initRef = useRef(false);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    (async () => {
      await initDb();

      if (!isSupabaseConfigured) {
        setAuthed(true);
        setReady(true);
        return;
      }

      const session = await getSession();
      if (session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email ?? '',
          name: (session.user.user_metadata?.name as string) ?? 'Athlete',
          created_at: session.user.created_at,
        });
        setAuthed(true);
        await syncPendingData(session.user.id);
      }
      setReady(true);
    })();
  }, [setUser]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const { data } = onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email ?? '',
          name: (session.user.user_metadata?.name as string) ?? 'Athlete',
          created_at: session.user.created_at,
        });
        setAuthed(true);
        await syncPendingData(session.user.id);
      }
      if (event === 'SIGNED_OUT') {
        useUserStore.getState().clearUser();
        setAuthed(false);
      }
    });

    return () => data.subscription.unsubscribe();
  }, [setUser]);

  useEffect(() => {
    if (!ready) return;

    const inAuth = segments[0] === 'auth';

    if (!isSupabaseConfigured) {
      if (inAuth) router.replace('/(tabs)');
      return;
    }

    if (!authed && !inAuth) {
      router.replace('/auth/login');
    } else if (authed && inAuth) {
      router.replace('/(tabs)');
    }
  }, [ready, authed, segments, router]);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      if (state.isConnected) {
        syncPendingData(getEffectiveUserId());
      }
    });
    return unsub;
  }, [getEffectiveUserId]);

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.button.primary} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.flex}>
      {!isSupabaseConfigured && (
        <View style={styles.devBanner}>
          <Text style={styles.devBannerText}>Local dev mode — user {LOCAL_DEV_USER_ID.slice(0, 8)}…</Text>
        </View>
      )}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="auth/login" />
        <Stack.Screen name="auth/register" />
        <Stack.Screen
          name="workout/new"
          options={{ presentation: 'modal', headerShown: true, title: 'New Workout' }}
        />
        <Stack.Screen name="exercise/[id]" options={{ headerShown: false }} />
      </Stack>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  devBanner: {
    backgroundColor: '#333',
    paddingVertical: 4,
    alignItems: 'center',
  },
  devBannerText: { color: '#aaa', fontSize: 11 },
});
