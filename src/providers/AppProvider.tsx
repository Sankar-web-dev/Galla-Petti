import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  Text,
  View,
} from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { useColorScheme, vars } from 'nativewind';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { db } from '@/database';
import migrations from '@/database/migrations/migrations';
import { seedDatabaseIfNeeded } from '@/database/seed';
import { useAppSettings } from '@/hooks/use-settings';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { configureNotifications } from '@/services/notifications';
import { useUIStore } from '@/stores/ui-store';
import { LockScreenOverlay } from '@/components/ui/LockScreenOverlay';
import { ToastBanner } from '@/components/ui/ToastBanner';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      retry: 1,
    },
  },
});

function ThemeAndLockManager({ children }: { children: React.ReactNode }) {
  const { data: settings } = useAppSettings();
  const { setColorScheme } = useColorScheme();
  const setLocked = useUIStore((s) => s.setLocked);
  const setLastBackgroundedAt = useUIStore((s) => s.setLastBackgroundedAt);
  const appStateRef = useRef<string>(AppState.currentState ?? 'active');
  const initialLockCheckedRef = useRef(false);

  useEffect(() => {
    configureNotifications();
  }, []);

  useEffect(() => {
    if (!settings) return;
    setColorScheme(settings.theme);

    if (!initialLockCheckedRef.current) {
      initialLockCheckedRef.current = true;
      if (settings.biometricLockEnabled) {
        setLocked(true);
      }
    }
  }, [settings, setColorScheme, setLocked]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;

      if (nextState === 'background' || nextState === 'inactive') {
        setLastBackgroundedAt(Date.now());
      } else if (
        nextState === 'active' &&
        (prevState === 'background' || prevState === 'inactive')
      ) {
        if (!settings?.biometricLockEnabled) return;
        const lastBg = useUIStore.getState().lastBackgroundedAt;
        if (!lastBg) return;
        const elapsedSeconds = (Date.now() - lastBg) / 1000;
        if (elapsedSeconds >= settings.biometricLockTimeoutSeconds) {
          setLocked(true);
        }
      }
    });

    return () => subscription.remove();
  }, [settings, setLastBackgroundedAt, setLocked]);

  return (
    <>
      {children}
      <LockScreenOverlay />
      <ToastBanner />
    </>
  );
}

function DatabaseGate({ children }: { children: React.ReactNode }) {
  const colors = useThemeColors();
  const { success, error } = useMigrations(db, migrations);
  const [seeded, setSeeded] = useState(false);
  const [seedError, setSeedError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    if (!success) return;
    let active = true;
    seedDatabaseIfNeeded()
      .then(() => {
        if (active) {
          setSeeded(true);
          setSeedError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setSeedError(
            err instanceof Error ? err.message : 'Failed to initialize data.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [success, retryTick]);

  if (error || seedError) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 px-6 dark:bg-slate-900">
        <Text className="text-lg font-bold text-red-600">
          Database Initialization Error
        </Text>
        <Text className="mt-2 text-center text-sm text-slate-600 dark:text-slate-300">
          {error?.message ?? seedError}
        </Text>
        <Pressable
          onPress={() => {
            setSeedError(null);
            setRetryTick((t) => t + 1);
          }}
          className="mt-5 rounded-xl bg-green-600 px-6 py-3"
        >
          <Text className="font-semibold text-white">Retry</Text>
        </Pressable>
      </View>
    );
  }

  if (!success || !seeded) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 dark:bg-slate-900">
        <ActivityIndicator size="large" color={colors.primary} />
        <Text className="mt-3 text-sm font-medium text-slate-500 dark:text-slate-400">
          Preparing Galla Petti...
        </Text>
      </View>
    );
  }

  return <ThemeAndLockManager>{children}</ThemeAndLockManager>;
}

// Sets the --accent-* CSS variables used by the green-* NativeWind classes.
// Must wrap every screen AND overlay (toasts, lock screen) so the accent
// palette resolves everywhere.
function AccentThemeProvider({ children }: { children: React.ReactNode }) {
  const colors = useThemeColors();
  return (
    <View style={[{ flex: 1 }, vars(colors.accentVars)]}>{children}</View>
  );
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AccentThemeProvider>
            <DatabaseGate>{children}</DatabaseGate>
          </AccentThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
