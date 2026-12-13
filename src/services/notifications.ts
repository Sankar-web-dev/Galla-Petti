import {
  AndroidImportance,
  SchedulableTriggerInputTypes,
  cancelScheduledNotificationAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';

const ANDROID_CHANNEL_ID = 'spendly-reminders';
const DAILY_REMINDER_ID = 'spendly-daily-expense-reminder';

let handlerConfigured = false;

export function configureNotifications(): void {
  if (handlerConfigured) return;
  handlerConfigured = true;

  setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Galla Petti Reminders & Alerts',
      importance: AndroidImportance.DEFAULT,
      vibrationPattern: [0, 200, 150, 200],
      lightColor: '#16A34A',
    });
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  try {
    configureNotifications();
    await ensureAndroidChannel();

    const current = await getPermissionsAsync();
    if (current.status === 'granted') {
      return true;
    }

    const asked = await requestPermissionsAsync();
    return asked.status === 'granted';
  } catch {
    return false;
  }
}

export async function scheduleDailyExpenseReminder(
  timeHHMM: string,
): Promise<boolean> {
  const granted = await requestNotificationPermissions();
  if (!granted) {
    return false;
  }

  const [hourStr, minStr] = timeHHMM.split(':');
  const hour = Math.min(23, Math.max(0, Number(hourStr) || 20));
  const minute = Math.min(59, Math.max(0, Number(minStr) || 0));

  await cancelDailyExpenseReminder();

  await scheduleNotificationAsync({
    identifier: DAILY_REMINDER_ID,
    content: {
      title: 'Log today’s expenses',
      body: 'Take 10 seconds to record your spending in Galla Petti and keep your streak accurate.',
      sound: true,
    },
    trigger: {
      type: SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: Platform.OS === 'android' ? ANDROID_CHANNEL_ID : undefined,
    },
  });

  return true;
}

export async function cancelDailyExpenseReminder(): Promise<void> {
  try {
    await cancelScheduledNotificationAsync(DAILY_REMINDER_ID);
  } catch {
    // Ignore if not scheduled
  }
}

export async function triggerBudgetWarningNotification(params: {
  monthLabel: string;
  percentage: number;
  spentLabel: string;
  budgetLabel: string;
  isExceeded: boolean;
}): Promise<void> {
  try {
    const current = await getPermissionsAsync();
    if (current.status !== 'granted') return;

    await ensureAndroidChannel();

    await scheduleNotificationAsync({
      content: {
        title: params.isExceeded
          ? `Monthly budget exceeded (${params.monthLabel})`
          : `Budget alert: ${params.percentage.toFixed(0)}% used (${params.monthLabel})`,
        body: params.isExceeded
          ? `You have spent ${params.spentLabel} against your ${params.budgetLabel} limit.`
          : `You have spent ${params.spentLabel} of your ${params.budgetLabel} monthly budget.`,
        sound: true,
      },
      trigger: null,
    });
  } catch {
    // Silently fail if local notification delivery is unavailable
  }
}
