import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { DynamicIcon } from './DynamicIcon';

interface EmptyStateProps {
  icon?: string;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon = 'Wallet',
  title,
  subtitle,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const colors = useThemeColors();
  return (
    <View className="items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
      <View className="mb-3 h-12 w-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-950">
        <DynamicIcon name={icon} size={24} color={colors.primary} />
      </View>
      <Text className="text-center text-lg font-semibold text-slate-900 dark:text-slate-50">
        {title}
      </Text>
      {subtitle ? (
        <Text className="mt-1 text-center text-base text-slate-500 dark:text-slate-400">
          {subtitle}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          className="mt-4 rounded-xl bg-green-600 px-5 py-2.5 active:opacity-80"
        >
          <Text className="text-base font-semibold text-white">
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
