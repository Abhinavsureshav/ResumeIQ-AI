import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

import { useMotionConfig } from '@/hooks/useMotionConfig';

interface Props {
  size?: number;
}

export function CareerGrowthIllustration({ size = 210 }: Props) {
  const { shouldReduceMotion } = useMotionConfig();
  const floatY = useSharedValue(0);

  useEffect(() => {
    if (shouldReduceMotion) {
      floatY.value = 0;
      return;
    }
    floatY.value = withRepeat(
      withSequence(
        withTiming(-7, { duration: 2100, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2100, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [shouldReduceMotion, floatY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }],
  }));

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Animated.View style={[StyleSheet.absoluteFill, animStyle]}>
        <Svg width={size} height={size} viewBox="0 0 220 220" fill="none">
          <Defs>
            <LinearGradient id="growthOrb" x1="25" y1="25" x2="195" y2="195" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#10B981" stopOpacity={0.22} />
              <Stop offset="100%" stopColor="#6C4DFF" stopOpacity={0.14} />
            </LinearGradient>
            <LinearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#6C4DFF" />
              <Stop offset="100%" stopColor="#3B82F6" />
            </LinearGradient>
          </Defs>

          <Circle cx="110" cy="110" r="88" fill="url(#growthOrb)" />

          {/* Glass Base Card */}
          <Rect x="40" y="48" width="140" height="124" rx="18" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth={1.2} />

          {/* Ascending Bars */}
          <Rect x="60" y="124" width="18" height="30" rx="6" fill="#DDD6FE" />
          <Rect x="88" y="106" width="18" height="48" rx="6" fill="#A78BFA" />
          <Rect x="116" y="88" width="18" height="66" rx="6" fill="url(#barGrad)" />
          <Rect x="144" y="68" width="18" height="86" rx="6" fill="#10B981" />

          {/* Trajectory Line */}
          <Path
            d="M64 114 L96 96 L124 80 L154 56"
            stroke="#0F172A"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx="64" cy="114" r="4.5" fill="#6C4DFF" stroke="#FFFFFF" strokeWidth={1.5} />
          <Circle cx="96" cy="96" r="4.5" fill="#6C4DFF" stroke="#FFFFFF" strokeWidth={1.5} />
          <Circle cx="124" cy="80" r="4.5" fill="#3B82F6" stroke="#FFFFFF" strokeWidth={1.5} />
          <Circle cx="154" cy="56" r="6" fill="#10B981" stroke="#FFFFFF" strokeWidth={2} />

          {/* Floating Star */}
          <Path
            d="M178 42 C179.2 48.2 182.8 51.8 189 53 C182.8 54.2 179.2 57.8 178 64 C176.8 57.8 173.2 54.2 167 53 C173.2 51.8 176.8 48.2 178 42 Z"
            fill="#6C4DFF"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
