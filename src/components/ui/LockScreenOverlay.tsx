import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Lock, ShieldCheck } from 'lucide-react-native';
import { authenticateBiometric } from '@/services/biometrics';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { useUIStore } from '@/stores/ui-store';

export function LockScreenOverlay() {
  const colors = useThemeColors();
  const isLocked = useUIStore((s) => s.isLocked);
  const setLocked = useUIStore((s) => s.setLocked);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!isLocked) return null;

  const handleUnlock = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const res = await authenticateBiometric('Unlock Galla Petti');
    setBusy(false);
    if (res.success) {
      setLocked(false);
    } else {
      setError(res.error ?? 'Authentication failed');
    }
  };

  return (
    <View className="absolute inset-0 z-50 items-center justify-center bg-slate-50 px-8 dark:bg-slate-900">
      <View className="mb-6 h-20 w-20 items-center justify-center rounded-3xl bg-green-100 dark:bg-green-950">
        <Lock size={38} color={colors.primary} />
      </View>
      <Text className="text-2xl font-bold text-slate-900 dark:text-slate-50">
        Galla Petti is Locked
      </Text>
      <Text className="mt-2 text-center text-sm text-slate-500 dark:text-slate-400">
        Verify your identity to access your offline expense records.
      </Text>

      {error ? (
        <Text className="mt-4 text-center text-sm font-medium text-red-600 dark:text-red-400">
          {error}
        </Text>
      ) : null}

      <Pressable
        onPress={handleUnlock}
        disabled={busy}
        className="mt-8 flex-row items-center rounded-2xl bg-green-600 px-8 py-4 active:opacity-85"
      >
        <ShieldCheck size={20} color="#FFFFFF" />
        <Text className="ml-2.5 text-base font-semibold text-white">
          {busy ? 'Verifying...' : 'Unlock with Biometrics'}
        </Text>
      </Pressable>
    </View>
  );
}
