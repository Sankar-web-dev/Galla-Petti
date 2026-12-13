import React, { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { getMonthShortName } from '@/utils/date';

interface MonthYearPickerModalProps {
  visible: boolean;
  year: number;
  month: number;
  onSelect: (year: number, month: number) => void;
  onClose: () => void;
}

export function MonthYearPickerModal({
  visible,
  year,
  month,
  onSelect,
  onClose,
}: MonthYearPickerModalProps) {
  const colors = useThemeColors();
  const [yearOffset, setYearOffset] = useState(0);
  const draftYear = year + yearOffset;

  const handleClose = () => {
    setYearOffset(0);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View className="flex-1 items-center justify-center bg-black/50 px-5">
        <View className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-xl font-bold text-slate-900 dark:text-slate-50">
              Select Month & Year
            </Text>
            <Pressable
              onPress={handleClose}
              className="h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700"
            >
              <X size={18} color="#64748B" />
            </Pressable>
          </View>

          <View className="mb-4 flex-row items-center justify-between rounded-2xl bg-slate-100 px-3 py-2 dark:bg-slate-700">
            <Pressable
              onPress={() => setYearOffset((o) => o - 1)}
              className="h-9 w-9 items-center justify-center rounded-xl active:opacity-70"
            >
              <ChevronLeft size={20} color={colors.primary} />
            </Pressable>
            <Text className="text-lg font-bold text-slate-900 dark:text-slate-50">
              {draftYear}
            </Text>
            <Pressable
              onPress={() => setYearOffset((o) => o + 1)}
              className="h-9 w-9 items-center justify-center rounded-xl active:opacity-70"
            >
              <ChevronRight size={20} color={colors.primary} />
            </Pressable>
          </View>

          <View className="flex-row flex-wrap justify-between gap-y-2.5">
            {Array.from({ length: 12 }, (_, idx) => {
              const m = idx + 1;
              const isSelected = m === month && draftYear === year;
              return (
                <Pressable
                  key={m}
                  onPress={() => {
                    onSelect(draftYear, m);
                    handleClose();
                  }}
                  style={{ width: '31%' }}
                  className={`items-center rounded-xl py-3 ${
                    isSelected
                      ? 'bg-green-600'
                      : 'bg-slate-100 dark:bg-slate-700'
                  }`}
                >
                  <Text
                    className={`text-base font-semibold ${
                      isSelected
                        ? 'text-white'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {getMonthShortName(m)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}
