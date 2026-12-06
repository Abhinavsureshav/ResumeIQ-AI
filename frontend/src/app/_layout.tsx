import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AnimatedLaunchSplash, ErrorBoundary } from '@/components/common';
import { AppStateProvider, useAppState } from '@/hooks/useAppState';
import { AppThemeProvider, useAppTheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function ThemedStack({ showLaunchSplash }: { showLaunchSplash: boolean }) {
  const { isDark, colors } = useAppTheme();

  return (
    <>
      <StatusBar style={showLaunchSplash || isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade_from_bottom',
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
        <Stack.Screen name="login" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen
          name="analyze/job-description"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="analyze/processing"
          options={{ animation: 'fade', gestureEnabled: false }}
        />
        <Stack.Screen
          name="results/[id]"
          options={{ animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="results/skill-gaps"
          options={{ animation: 'slide_from_right' }}
        />
      </Stack>
    </>
  );
}

function RootNavigator() {
  const { isHydrated, settings } = useAppState();
  const [showLaunchSplash, setShowLaunchSplash] = useState(true);

  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  const appReady = isHydrated && (fontsLoaded || Boolean(fontError));

  useEffect(() => {
    if (appReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [appReady]);

  if (!appReady) {
    return null;
  }

  return (
    <AppThemeProvider preference={settings.theme}>
      <ThemedStack showLaunchSplash={showLaunchSplash} />
      {showLaunchSplash ? (
        <AnimatedLaunchSplash onFinish={() => setShowLaunchSplash(false)} />
      ) : null}
    </AppThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <AppStateProvider>
            <RootNavigator />
          </AppStateProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
