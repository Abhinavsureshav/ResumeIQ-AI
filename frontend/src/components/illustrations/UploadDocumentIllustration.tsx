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

export function UploadDocumentIllustration({ size = 156 }: Props) {
  const { shouldReduceMotion } = useMotionConfig();
  const arrowY = useSharedValue(0);

  useEffect(() => {
    if (shouldReduceMotion) {
      arrowY.value = 0;
      return;
    }
    arrowY.value = withRepeat(
      withSequence(
        withTiming(-7, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1200, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [shouldReduceMotion, arrowY]);

  const arrowStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: arrowY.value }],
  }));

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 180 180" fill="none">
        <Defs>
          <LinearGradient id="upOrb" x1="20" y1="20" x2="160" y2="160" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#6C4DFF" stopOpacity={0.2} />
            <Stop offset="100%" stopColor="#3B82F6" stopOpacity={0.08} />
          </LinearGradient>
          <LinearGradient id="upSheet" x1="50" y1="30" x2="130" y2="145" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#6C4DFF" />
            <Stop offset="100%" stopColor="#3B82F6" />
          </LinearGradient>
        </Defs>
        <Circle cx="90" cy="90" r="72" fill="url(#upOrb)" />
        <Rect x="48" y="34" width="84" height="108" rx="16" fill="url(#upSheet)" />
        <Rect x="56" y="42" width="68" height="92" rx="12" fill="#0F172A" fillOpacity={0.18} />
        <Rect x="64" y="106" width="52" height="16" rx="8" fill="#FFFFFF" fillOpacity={0.2} />
        <Rect x="72" y="112" width="36" height="4" rx="2" fill="#FFFFFF" fillOpacity={0.85} />
      </Svg>

      <Animated.View style={[StyleSheet.absoluteFill, arrowStyle]} pointerEvents="none">
        <Svg width={size} height={size} viewBox="0 0 180 180" fill="none">
          <Circle cx="90" cy="76" r="20" fill="#FFFFFF" />
          <Path
            d="M90 84 V68 M83 75 L90 68 L97 75"
            stroke="#6C4DFF"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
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
