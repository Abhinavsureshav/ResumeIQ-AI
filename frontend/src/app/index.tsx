import { Redirect } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { useAppState } from '@/hooks/useAppState';
import { useAppTheme } from '@/theme';

export default function IndexRoute() {
  const { isHydrated, settings, authStrategy } = useAppState();
  const { colors } = useAppTheme();

  if (!isHydrated) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  if (!settings.onboardingCompleted) {
    return <Redirect href="/onboarding" />;
  }

  if (authStrategy === 'none') {
    return <Redirect href="/login" />;
  }

  return <Redirect href="/(tabs)" />;
}
