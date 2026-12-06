import React, { useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useHaptics } from '@/hooks/useHaptics';
import { useMotionConfig } from '@/hooks/useMotionConfig';
import { useAppTheme } from '@/theme';
import { FontFamilies, Radii, Spacing } from '@/theme/tokens';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface AnimatedSegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  selectedValue: T;
  onChange: (value: T) => void;
}

export function AnimatedSegmentedControl<T extends string>({
  options,
  selectedValue,
  onChange,
}: AnimatedSegmentedControlProps<T>) {
  const { colors } = useAppTheme();
  const { shouldReduceMotion } = useMotionConfig();
  const { selection } = useHaptics();
  const [containerWidth, setContainerWidth] = useState(0);

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === selectedValue)
  );
  const segmentWidth = containerWidth > 0 ? (containerWidth - 8) / options.length : 0;
  const translateX = useSharedValue(selectedIndex * segmentWidth);

  React.useEffect(() => {
    const target = selectedIndex * segmentWidth;
    if (shouldReduceMotion) {
      translateX.value = target;
    } else {
      translateX.value = withSpring(target, { damping: 20, stiffness: 260 });
    }
  }, [selectedIndex, segmentWidth, shouldReduceMotion, translateX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    width: Math.max(0, segmentWidth),
    transform: [{ translateX: translateX.value }],
  }));

  const handleLayout = (event: LayoutChangeEvent) => {
    setContainerWidth(event.nativeEvent.layout.width);
  };

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceElevated,
          borderColor: colors.cardBorder,
        },
      ]}
    >
      {segmentWidth > 0 ? (
        <Animated.View
          style={[
            styles.indicator,
            {
              backgroundColor: colors.surface,
              shadowColor: colors.shadowColor,
            },
            indicatorStyle,
          ]}
        />
      ) : null}

      {options.map((opt) => {
        const active = opt.value === selectedValue;
        return (
          <Pressable
            key={opt.value}
            onPress={() => {
              if (!active) {
                selection();
                onChange(opt.value);
              }
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={styles.segment}
          >
            <Text
              style={[
                styles.label,
                {
                  color: active ? colors.text : colors.textSecondary,
                  fontFamily: active ? FontFamilies.bodySemiBold : FontFamilies.bodyMedium,
                },
              ]}
              numberOfLines={1}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: Radii.md,
    padding: 4,
    borderWidth: 1,
    position: 'relative',
    minHeight: 48,
  },
  indicator: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: Radii.sm,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    zIndex: 1,
  },
  label: {
    fontSize: 13.5,
  },
});
