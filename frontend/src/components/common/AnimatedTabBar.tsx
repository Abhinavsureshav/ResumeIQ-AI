import type { Tabs } from 'expo-router';
import { Clock, Home, Settings, Sparkles } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useHaptics } from '@/hooks/useHaptics';
import { useMotionConfig } from '@/hooks/useMotionConfig';
import { useAppTheme } from '@/theme';
import { FontFamilies, Radii, Spacing } from '@/theme/tokens';

type TabBarRenderer = NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>;
type AnimatedTabBarProps = Parameters<TabBarRenderer>[0];

const TAB_META: Record<
  string,
  {
    label: string;
    renderIcon: (color: string, active: boolean) => React.ReactNode;
  }
> = {
  index: {
    label: 'Home',
    renderIcon: (color, active) => (
      <Home size={20} color={color} strokeWidth={active ? 2.4 : 1.9} />
    ),
  },
  analyze: {
    label: 'Analyze',
    renderIcon: (color, active) => (
      <Sparkles size={20} color={color} strokeWidth={active ? 2.4 : 1.9} />
    ),
  },
  history: {
    label: 'History',
    renderIcon: (color, active) => (
      <Clock size={20} color={color} strokeWidth={active ? 2.4 : 1.9} />
    ),
  },
  settings: {
    label: 'Settings',
    renderIcon: (color, active) => (
      <Settings size={20} color={color} strokeWidth={active ? 2.4 : 1.9} />
    ),
  },
};

export function AnimatedTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets: tabInsets,
}: AnimatedTabBarProps) {
  const safeInsets = useSafeAreaInsets();
  const insets = tabInsets ?? safeInsets;
  const { colors } = useAppTheme();
  const { shouldReduceMotion } = useMotionConfig();
  const { selection } = useHaptics();
  const [barWidth, setBarWidth] = useState(0);

  const visibleRoutes = state.routes.filter((r) => Boolean(TAB_META[r.name]));
  const activeVisibleIndex = Math.max(
    0,
    visibleRoutes.findIndex((r) => r.key === state.routes[state.index]?.key)
  );

  const slotWidth = barWidth > 0 ? (barWidth - 16) / visibleRoutes.length : 0;
  const indicatorX = useSharedValue(0);

  useEffect(() => {
    const target = activeVisibleIndex * slotWidth;
    if (shouldReduceMotion) {
      indicatorX.value = target;
    } else {
      indicatorX.value = withSpring(target, { damping: 18, stiffness: 240 });
    }
  }, [activeVisibleIndex, slotWidth, shouldReduceMotion, indicatorX]);

  const pillStyle = useAnimatedStyle(() => ({
    width: Math.max(0, slotWidth),
    transform: [{ translateX: indicatorX.value }],
  }));

  const handleLayout = (e: LayoutChangeEvent) => {
    setBarWidth(e.nativeEvent.layout.width);
  };

  return (
    <View
      style={[
        styles.outerWrap,
        {
          paddingBottom: Math.max(insets.bottom, Spacing.sm),
        },
      ]}
      pointerEvents="box-none"
    >
      <View
        onLayout={handleLayout}
        style={[
          styles.bar,
          {
            backgroundColor: colors.tabBarBg,
            borderColor: colors.cardBorder,
            shadowColor: colors.shadowColor,
          },
        ]}
      >
        {slotWidth > 0 ? (
          <Animated.View
            style={[
              styles.activePill,
              {
                backgroundColor: colors.primarySoft,
              },
              pillStyle,
            ]}
          />
        ) : null}

        {visibleRoutes.map((route) => {
          const { options } = descriptors[route.key];
          const focused = state.routes[state.index]?.key === route.key;
          const meta = TAB_META[route.name];
          const iconColor = focused ? colors.primary : colors.textMuted;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              selection();
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={focused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel || meta.label}
              onPress={onPress}
              style={styles.tabItem}
            >
              {meta.renderIcon(iconColor, focused)}
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: focused ? colors.primary : colors.textMuted,
                    fontFamily: focused ? FontFamilies.bodySemiBold : FontFamilies.bodyMedium,
                  },
                ]}
                numberOfLines={1}
              >
                {meta.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    bottom: 0,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: 8,
    minHeight: 66,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 10,
    position: 'relative',
  },
  activePill: {
    position: 'absolute',
    top: 8,
    bottom: 8,
    left: 8,
    borderRadius: Radii.lg,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 48,
    zIndex: 1,
  },
  tabLabel: {
    fontSize: 11.5,
  },
});
