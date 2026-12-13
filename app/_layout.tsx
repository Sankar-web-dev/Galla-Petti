import '../global.css';
import React from 'react';
import { DarkTheme, DefaultTheme, ThemeProvider, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { AppProvider } from '@/providers/AppProvider';

function RootNavigator() {
  const colors = useThemeColors();

  return (
    <ThemeProvider value={colors.isDark ? DarkTheme : DefaultTheme}>
      <StatusBar style={colors.isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.textPrimary,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="transaction/add"
          options={{
            title: 'Add Transaction',
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="transaction/[id]"
          options={{
            title: 'Transaction Details',
          }}
        />
        <Stack.Screen
          name="settings/index"
          options={{
            title: 'Settings',
          }}
        />
        <Stack.Screen
          name="settings/categories"
          options={{
            title: 'Manage Categories',
          }}
        />
        <Stack.Screen
          name="settings/payment-methods"
          options={{
            title: 'Payment Methods',
          }}
        />
        <Stack.Screen
          name="settings/budget"
          options={{
            title: 'Monthly Budget',
          }}
        />
        <Stack.Screen
          name="settings/backup"
          options={{
            title: 'Backup & Export',
          }}
        />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AppProvider>
      <RootNavigator />
    </AppProvider>
  );
}
