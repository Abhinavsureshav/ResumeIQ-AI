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

export function JobMatchIllustration({ size = 210 }: Props) {
  const { shouldReduceMotion } = useMotionConfig();
  const pulse = useSharedValue(1);
  const leftOffset = useSharedValue(0);
  const rightOffset = useSharedValue(0);

  useEffect(() => {
    if (shouldReduceMotion) {
      pulse.value = 1;
      leftOffset.value = 0;
      rightOffset.value = 0;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.12, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
    leftOffset.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
        withTiming(2, { duration: 2000, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
    rightOffset.value = withRepeat(
      withSequence(
        withTiming(5, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
        withTiming(-2, { duration: 2000, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [shouldReduceMotion, pulse, leftOffset, rightOffset]);

  const leftStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: leftOffset.value }],
  }));

  const rightStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: rightOffset.value }],
  }));

  const nodeStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 220 220" fill="none">
        <Defs>
          <LinearGradient id="matchGlow" x1="20" y1="30" x2="200" y2="190" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#6C4DFF" stopOpacity={0.22} />
            <Stop offset="100%" stopColor="#3B82F6" stopOpacity={0.08} />
          </LinearGradient>
        </Defs>
        <Circle cx="110" cy="110" r="88" fill="url(#matchGlow)" />
        <Path
          d="M72 95 C92 80, 128 80, 148 95"
          stroke="#A78BFA"
          strokeWidth={2}
          strokeDasharray="5 5"
        />
        <Path
          d="M72 132 C92 147, 128 147, 148 132"
          stroke="#60A5FA"
          strokeWidth={2}
          strokeDasharray="5 5"
        />
      </Svg>

      {/* Left Resume Card */}
      <Animated.View style={[StyleSheet.absoluteFill, leftStyle]} pointerEvents="none">
        <Svg width={size} height={size} viewBox="0 0 220 220" fill="none">
          <Rect x="28" y="60" width="68" height="96" rx="12" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1} />
          <Rect x="38" y="72" width="32" height="5" rx="2.5" fill="#6C4DFF" />
          <Rect x="38" y="84" width="48" height="4" rx="2" fill="#94A3B8" fillOpacity={0.65} />
          <Rect x="38" y="94" width="40" height="4" rx="2" fill="#94A3B8" fillOpacity={0.5} />
          <Rect x="38" y="110" width="24" height="10" rx="5" fill="#D1FAE5" />
          <Rect x="64" y="110" width="22" height="10" rx="5" fill="#EDE9FE" />
          <Rect x="38" y="128" width="44" height="10" rx="5" fill="#DBEAFE" />
        </Svg>
      </Animated.View>

      {/* Right Job Description Card */}
      <Animated.View style={[StyleSheet.absoluteFill, rightStyle]} pointerEvents="none">
        <Svg width={size} height={size} viewBox="0 0 220 220" fill="none">
          <Rect x="124" y="64" width="68" height="96" rx="12" fill="#0F172A" stroke="#6C4DFF" strokeWidth={1.5} />
          <Rect x="134" y="76" width="36" height="5" rx="2.5" fill="#A78BFA" />
          <Rect x="134" y="88" width="46" height="4" rx="2" fill="#CBD5E1" fillOpacity={0.65} />
          <Rect x="134" y="98" width="38" height="4" rx="2" fill="#CBD5E1" fillOpacity={0.45} />
          <Circle cx="139" cy="116" r="4" fill="#10B981" />
          <Rect x="148" y="114" width="32" height="4" rx="2" fill="#E2E8F0" />
          <Circle cx="139" cy="130" r="4" fill="#F59E0B" />
          <Rect x="148" y="128" width="28" height="4" rx="2" fill="#E2E8F0" />
          <Circle cx="139" cy="144" r="4" fill="#3B82F6" />
          <Rect x="148" y="142" width="34" height="4" rx="2" fill="#E2E8F0" />
        </Svg>
      </Animated.View>

      {/* Center Match Core */}
      <Animated.View style={[StyleSheet.absoluteFill, nodeStyle]} pointerEvents="none">
        <Svg width={size} height={size} viewBox="0 0 220 220" fill="none">
          <Circle cx="110" cy="110" r="19" fill="#6C4DFF" />
          <Circle cx="110" cy="110" r="14" fill="#8B5CF6" />
          <Path
            d="M104 110 L108.5 114.5 L117 105.5"
            stroke="#FFFFFF"
            strokeWidth={2.8}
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
