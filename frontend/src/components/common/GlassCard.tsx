import { BlurView } from 'expo-blur';
import React from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/theme';
import { Radii, Spacing } from '@/theme/tokens';

interface SurfaceCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  glass?: boolean;
  padding?: number;
}

export function SurfaceCard({
  children,
  style,
  glass = false,
  padding = Spacing.lg,
}: SurfaceCardProps) {
  const { colors, isDark } = useAppTheme();

  if (glass && Platform.OS !== 'web') {
    return (
      <View
        style={[
          styles.base,
          {
            borderColor: colors.cardBorder,
            shadowColor: colors.shadowColor,
            backgroundColor: colors.surfaceGlass,
          },
          style,
        ]}
      >
        <BlurView
          intensity={isDark ? 32 : 46}
          tint={isDark ? 'dark' : 'light'}
          style={[styles.blurInner, { padding }]}
        >
          {children}
        </BlurView>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: glass ? colors.surfaceGlass : colors.surface,
          borderColor: colors.cardBorder,
          shadowColor: colors.shadowColor,
          padding,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },
  blurInner: {
    width: '100%',
  },
});
