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

export function NetworkErrorIllustration({ size = 156 }: Props) {
  const { shouldReduceMotion } = useMotionConfig();
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (shouldReduceMotion) {
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [shouldReduceMotion, pulse]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Animated.View style={[StyleSheet.absoluteFill, animStyle]}>
        <Svg width={size} height={size} viewBox="0 0 180 180" fill="none">
          <Defs>
            <LinearGradient id="errBg" x1="20" y1="20" x2="160" y2="160" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#EF4444" stopOpacity={0.2} />
              <Stop offset="100%" stopColor="#F59E0B" stopOpacity={0.08} />
            </LinearGradient>
          </Defs>
          <Circle cx="90" cy="90" r="68" fill="url(#errBg)" />
          <Path
            d="M54 114 C40 114 34 100 42 88 C48 80 58 80 62 82 C68 64 88 56 106 62 C122 68 128 84 128 92 C138 92 144 102 140 110 C138 114 132 114 126 114 H54 Z"
            fill="#FFFFFF"
            stroke="#FCA5A5"
            strokeWidth={2}
          />
          <Circle cx="90" cy="96" r="18" fill="#EF4444" />
          <Rect x="88" y="86" width="4" height="12" rx="2" fill="#FFFFFF" />
          <Circle cx="90" cy="104" r="2.2" fill="#FFFFFF" />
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
