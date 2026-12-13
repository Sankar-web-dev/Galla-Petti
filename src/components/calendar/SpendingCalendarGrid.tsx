import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { SPENDING_LEVEL_COLORS } from '@/constants/colors';
import { useThemeColors } from '@/hooks/use-theme-colors';
import type {
  CalendarDayCell,
  CalendarViewMode,
  DailyTotal,
  SpendingThresholds,
} from '@/types';
import { getSpendingColor } from '@/utils/calculations';
import { formatCurrency } from '@/utils/currency';

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface SpendingCalendarGridProps {
  cells: CalendarDayCell[];
  dailyTotals: Record<string, DailyTotal>;
  selectedDate: string;
  viewMode: CalendarViewMode;
  thresholds: SpendingThresholds;
  currencySymbol: string;
  hideAmounts: boolean;
  isDark: boolean;
  onSelectDate: (date: string) => void;
}

export function SpendingCalendarGrid({
  cells,
  dailyTotals,
  selectedDate,
  viewMode,
  thresholds,
  currencySymbol,
  hideAmounts,
  isDark,
  onSelectDate,
}: SpendingCalendarGridProps) {
  const colors = useThemeColors();
  const accent = colors.palette.shades;
  const legendPalette = isDark
    ? SPENDING_LEVEL_COLORS.dark
    : SPENDING_LEVEL_COLORS.light;

  const t1 = formatCurrency(thresholds.tier1MaxPaise, currencySymbol, {
    compact: false,
  });
  const t2 = formatCurrency(thresholds.tier2MaxPaise, currencySymbol, {
    compact: false,
  });
  const t3 = formatCurrency(thresholds.tier3MaxPaise, currencySymbol, {
    compact: false,
  });

  const rows: CalendarDayCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    rows.push(cells.slice(i, i + 7));
  }

  return (
    <View className="rounded-3xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
      {/* Monday-first Weekday Headers */}
      <View className="mb-2 flex-row">
        {WEEKDAY_HEADERS.map((day) => (
          <View key={day} className="flex-1 items-center py-1">
            <Text className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400">
              {day}
            </Text>
          </View>
        ))}
      </View>

      {/* Calendar Rows */}
      <View className="gap-1.5">
        {rows.map((week, rowIdx) => (
          <View key={rowIdx} className="flex-row gap-1">
            {week.map((cell) => {
              const totals = dailyTotals[cell.date];
              const expense = totals?.expense ?? 0;
              const income = totals?.income ?? 0;
              const net = totals?.net ?? 0;
              const isSelected = cell.date === selectedDate;

              let cellBg = 'transparent';
              let cellText = isDark ? '#F8FAFC' : '#0F172A';
              let cellBorder = 'transparent';

              if (!cell.inCurrentMonth) {
                cellBg = 'transparent';
                cellText = isDark ? '#475569' : '#CBD5E1';
              } else if (viewMode === 'expense') {
                const styleInfo = getSpendingColor(expense, {
                  isDark,
                  inCurrentMonth: true,
                  isFuture: cell.isFuture,
                  thresholds,
                });
                cellBg = styleInfo.bg;
                cellText = styleInfo.text;
                cellBorder = styleInfo.border;
              } else if (cell.isFuture) {
                cellBg = isDark ? '#1E293B' : '#F1F5F9';
                cellText = isDark ? '#64748B' : '#94A3B8';
                cellBorder = isDark ? '#334155' : '#E2E8F0';
              } else if (viewMode === 'income') {
                if (income > 0) {
                  cellBg = isDark ? accent['900'] : accent['100'];
                  cellText = isDark ? accent['300'] : accent['800'];
                  cellBorder = isDark ? accent['800'] : accent['200'];
                } else {
                  cellBg = isDark ? '#0F172A' : '#F8FAFC';
                  cellText = isDark ? '#94A3B8' : '#64748B';
                  cellBorder = isDark ? '#334155' : '#E2E8F0';
                }
              } else {
                // Net balance mode
                if (net > 0) {
                  cellBg = isDark ? accent['900'] : accent['100'];
                  cellText = isDark ? accent['300'] : accent['800'];
                  cellBorder = isDark ? accent['800'] : accent['200'];
                } else if (net < 0) {
                  cellBg = isDark ? '#7F1D1D' : '#FEE2E2';
                  cellText = isDark ? '#FCA5A5' : '#991B1B';
                  cellBorder = isDark ? '#991B1B' : '#FECACA';
                } else {
                  cellBg = isDark ? '#0F172A' : '#F8FAFC';
                  cellText = isDark ? '#94A3B8' : '#64748B';
                  cellBorder = isDark ? '#334155' : '#E2E8F0';
                }
              }

              let displayValue = '';
              if (cell.inCurrentMonth && (!cell.isFuture || expense > 0 || income > 0)) {
                if (viewMode === 'expense') {
                  displayValue =
                    !cell.isFuture || expense > 0
                      ? formatCurrency(expense, currencySymbol, {
                          hidden: hideAmounts,
                          compact: true,
                        })
                      : '';
                } else if (viewMode === 'income') {
                  displayValue =
                    income > 0
                      ? formatCurrency(income, currencySymbol, {
                          hidden: hideAmounts,
                          compact: true,
                        })
                      : '—';
                } else {
                  displayValue =
                    income > 0 || expense > 0
                      ? formatCurrency(net, currencySymbol, {
                          hidden: hideAmounts,
                          compact: true,
                          showSign: true,
                        })
                      : '—';
                }
              }

              return (
                <Pressable
                  key={cell.date}
                  onPress={() => onSelectDate(cell.date)}
                  style={{
                    backgroundColor: cellBg,
                    borderColor: isSelected
                      ? colors.primary
                      : cell.isToday
                        ? isDark
                          ? '#E2E8F0'
                          : '#0F172A'
                        : cellBorder,
                    borderWidth: isSelected ? 2 : cell.isToday ? 1.5 : 1,
                  }}
                  className="min-h-[54px] flex-1 items-center justify-between rounded-xl px-0.5 py-1.5 active:opacity-80"
                >
                  <View className="w-full flex-row items-center justify-between px-1">
                    <Text
                      style={{ color: cellText }}
                      className={`text-xs ${
                        cell.isToday || isSelected ? 'font-extrabold' : 'font-semibold'
                      }`}
                    >
                      {cell.dayNumber}
                    </Text>
                    {cell.inCurrentMonth && income > 0 && viewMode === 'expense' ? (
                      <View className="h-1.5 w-1.5 rounded-full bg-green-600" />
                    ) : null}
                  </View>

                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={{ color: cellText }}
                    className="text-xs font-bold"
                  >
                    {displayValue}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      {/* Legend */}
      {viewMode === 'expense' ? (
        <View className="mt-3.5 border-t border-slate-100 pt-3 dark:border-slate-700">
          <View className="flex-row flex-wrap items-center justify-between gap-y-2">
            <LegendPill
              color={legendPalette.none.bg}
              border={legendPalette.none.border}
              label="₹0 logged"
            />
            <LegendPill
              color={legendPalette.tier1.bg}
              border={legendPalette.tier1.border}
              label={`≤ ${t1}`}
            />
            <LegendPill
              color={legendPalette.tier2.bg}
              border={legendPalette.tier2.border}
              label={`≤ ${t2}`}
            />
            <LegendPill
              color={legendPalette.tier3.bg}
              border={legendPalette.tier3.border}
              label={`≤ ${t3}`}
            />
            <LegendPill
              color={legendPalette.tier4.bg}
              border={legendPalette.tier4.border}
              label={`> ${t3}`}
            />
          </View>
          <View className="mt-2 flex-row items-center justify-between">
            <View className="flex-row items-center">
              <View className="mr-1.5 h-2 w-2 rounded-full bg-green-600" />
              <Text className="text-xs text-slate-500 dark:text-slate-400">
                Green dot indicates income recorded
              </Text>
            </View>
            <View className="flex-row items-center">
              <View
                style={{
                  backgroundColor: legendPalette.future.bg,
                  borderColor: legendPalette.future.border,
                }}
                className="mr-1.5 h-3 w-3 rounded border"
              />
              <Text className="text-xs text-slate-500 dark:text-slate-400">
                Future
              </Text>
            </View>
          </View>
        </View>
      ) : (
        <View className="mt-3 border-t border-slate-100 pt-2.5 dark:border-slate-700">
          <Text className="text-center text-xs text-slate-500 dark:text-slate-400">
            {viewMode === 'income'
              ? 'Highlighted dates show days with recorded income'
              : 'Green indicates net positive savings; red indicates net spending'}
          </Text>
        </View>
      )}
    </View>
  );
}

function LegendPill({
  color,
  border,
  label,
}: {
  color: string;
  border: string;
  label: string;
}) {
  return (
    <View className="flex-row items-center">
      <View
        style={{ backgroundColor: color, borderColor: border }}
        className="mr-1 h-3.5 w-3.5 rounded border"
      />
      <Text className="text-xs font-medium text-slate-600 dark:text-slate-300">
        {label}
      </Text>
    </View>
  );
}
