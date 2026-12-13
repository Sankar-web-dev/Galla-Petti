import { create } from 'zustand';
import type { CalendarViewMode } from '@/types';
import { addMonths, getLocalDate, parseLocalDateParts } from '@/utils/date';

export interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface UIState {
  // Dashboard selected month
  dashboardYear: number;
  dashboardMonth: number;
  setDashboardMonth: (year: number, month: number) => void;
  shiftDashboardMonth: (delta: number) => void;

  // Calendar state
  calendarYear: number;
  calendarMonth: number;
  selectedCalendarDate: string;
  calendarViewMode: CalendarViewMode;
  setCalendarMonth: (year: number, month: number) => void;
  shiftCalendarMonth: (delta: number) => void;
  setSelectedCalendarDate: (date: string) => void;
  jumpCalendarToToday: () => void;
  setCalendarViewMode: (mode: CalendarViewMode) => void;

  // Toast feedback
  toast: ToastState | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  clearToast: () => void;

  // App lock state
  isLocked: boolean;
  lastBackgroundedAt: number | null;
  setLocked: (locked: boolean) => void;
  setLastBackgroundedAt: (ts: number | null) => void;

  // Session threshold notification guard
  notifiedBudgetLevelByMonth: Record<string, '80' | '100'>;
  markBudgetLevelNotified: (monthKey: string, level: '80' | '100') => void;
}

const initialToday = getLocalDate();
const initialParts = parseLocalDateParts(initialToday);

export const useUIStore = create<UIState>((set) => ({
  dashboardYear: initialParts.year,
  dashboardMonth: initialParts.month,
  setDashboardMonth: (year, month) =>
    set({ dashboardYear: year, dashboardMonth: month }),
  shiftDashboardMonth: (delta) =>
    set((state) => {
      const next = addMonths(state.dashboardYear, state.dashboardMonth, delta);
      return { dashboardYear: next.year, dashboardMonth: next.month };
    }),

  calendarYear: initialParts.year,
  calendarMonth: initialParts.month,
  selectedCalendarDate: initialToday,
  calendarViewMode: 'expense',
  setCalendarMonth: (year, month) =>
    set({ calendarYear: year, calendarMonth: month }),
  shiftCalendarMonth: (delta) =>
    set((state) => {
      const next = addMonths(state.calendarYear, state.calendarMonth, delta);
      const today = getLocalDate();
      const todayParts = parseLocalDateParts(today);
      const nextSelected =
        next.year === todayParts.year && next.month === todayParts.month
          ? today
          : `${next.year}-${String(next.month).padStart(2, '0')}-01`;
      return {
        calendarYear: next.year,
        calendarMonth: next.month,
        selectedCalendarDate: nextSelected,
      };
    }),
  setSelectedCalendarDate: (date) => set({ selectedCalendarDate: date }),
  jumpCalendarToToday: () => {
    const today = getLocalDate();
    const parts = parseLocalDateParts(today);
    set({
      calendarYear: parts.year,
      calendarMonth: parts.month,
      selectedCalendarDate: today,
    });
  },
  setCalendarViewMode: (mode) => set({ calendarViewMode: mode }),

  toast: null,
  showToast: (message, type = 'success') =>
    set({
      toast: { id: Date.now(), message, type },
    }),
  clearToast: () => set({ toast: null }),

  isLocked: false,
  lastBackgroundedAt: null,
  setLocked: (locked) => set({ isLocked: locked }),
  setLastBackgroundedAt: (ts) => set({ lastBackgroundedAt: ts }),

  notifiedBudgetLevelByMonth: {},
  markBudgetLevelNotified: (monthKey, level) =>
    set((state) => ({
      notifiedBudgetLevelByMonth: {
        ...state.notifiedBudgetLevelByMonth,
        [monthKey]: level,
      },
    })),
}));
