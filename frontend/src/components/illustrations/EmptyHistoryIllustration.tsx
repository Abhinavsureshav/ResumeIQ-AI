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

export function EmptyHistoryIllustration({ size = 160 }: Props) {
  const { shouldReduceMotion } = useMotionConfig();
  const floatY = useSharedValue(0);

  useEffect(() => {
    if (shouldReduceMotion) {
      floatY.value = 0;
      return;
    }
    floatY.value = withRepeat(
      withSequence(
        withTiming(-6, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2200, easing: Easing.inOut(Easing.sin) })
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
        <Svg width={size} height={size} viewBox="0 0 180 180" fill="none">
          <Defs>
            <LinearGradient id="emptyBg" x1="20" y1="20" x2="160" y2="160" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#A78BFA" stopOpacity={0.2} />
              <Stop offset="100%" stopColor="#3B82F6" stopOpacity={0.08} />
            </LinearGradient>
          </Defs>
          <Circle cx="90" cy="90" r="70" fill="url(#emptyBg)" />
          <Rect x="48" y="42" width="76" height="92" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1.2} transform="rotate(-6 86 88)" />
          <Rect x="56" y="46" width="76" height="92" rx="14" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth={1.2} />
          <Rect x="70" y="64" width="38" height="6" rx="3" fill="#6C4DFF" fillOpacity={0.7} />
          <Rect x="70" y="78" width="48" height="4" rx="2" fill="#94A3B8" fillOpacity={0.5} />
          <Rect x="70" y="88" width="42" height="4" rx="2" fill="#94A3B8" fillOpacity={0.4} />
          <Circle cx="122" cy="120" r="18" fill="#6C4DFF" />
          <Circle cx="120" cy="118" r="6" stroke="#FFFFFF" strokeWidth={2.2} />
          <Path d="M125 123 L130 128" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" />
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
