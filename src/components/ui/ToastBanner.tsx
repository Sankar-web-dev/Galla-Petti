import React, { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUIStore } from '@/stores/ui-store';

export function ToastBanner() {
  const toast = useUIStore((s) => s.toast);
  const clearToast = useUIStore((s) => s.clearToast);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      clearToast();
    }, 2800);
    return () => clearTimeout(timer);
  }, [toast, clearToast]);

  if (!toast) return null;

  const bgClass =
    toast.type === 'error'
      ? 'bg-red-600'
      : toast.type === 'info'
        ? 'bg-slate-800'
        : 'bg-green-600';

  const Icon =
    toast.type === 'error'
      ? AlertCircle
      : toast.type === 'info'
        ? Info
        : CheckCircle2;

  return (
    <Animated.View
      entering={FadeInUp.duration(220)}
      exiting={FadeOutUp.duration(180)}
      style={{ top: insets.top + 8, zIndex: 50, elevation: 50 }}
      className="absolute left-4 right-4"
      pointerEvents="box-none"
    >
      <Pressable
        onPress={clearToast}
        className={`${bgClass} flex-row items-center rounded-2xl px-4 py-3 shadow-md`}
      >
        <Icon size={20} color="#FFFFFF" />
        <View className="ml-3 flex-1">
          <Text className="text-sm font-semibold text-white">
            {toast.message}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}
