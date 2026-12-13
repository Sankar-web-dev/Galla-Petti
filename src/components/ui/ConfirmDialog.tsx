import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
  secondaryLabel,
  onSecondary,
}: ConfirmDialogProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View className="flex-1 items-center justify-center bg-black/50 px-6">
        <View className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <Text className="text-xl font-bold text-slate-900 dark:text-slate-50">
            {title}
          </Text>
          <Text className="mt-2 text-base leading-5 text-slate-600 dark:text-slate-300">
            {message}
          </Text>

          {secondaryLabel && onSecondary ? (
            <Pressable
              onPress={onSecondary}
              className="mt-4 items-center rounded-xl border border-green-600 py-2.5 active:opacity-80"
            >
              <Text className="text-base font-semibold text-green-600 dark:text-green-400">
                {secondaryLabel}
              </Text>
            </Pressable>
          ) : null}

          <View className="mt-5 flex-row gap-3">
            <Pressable
              onPress={onCancel}
              className="flex-1 items-center rounded-xl bg-slate-100 py-3 active:opacity-80 dark:bg-slate-700"
            >
              <Text className="text-base font-semibold text-slate-700 dark:text-slate-200">
                {cancelLabel}
              </Text>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              className={`flex-1 items-center rounded-xl py-3 active:opacity-80 ${
                destructive ? 'bg-red-600' : 'bg-green-600'
              }`}
            >
              <Text className="text-base font-semibold text-white">
                {confirmLabel}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
