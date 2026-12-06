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

export function FloatingResumeIllustration({ size = 210 }: Props) {
  const { shouldReduceMotion } = useMotionConfig();
  const floatY = useSharedValue(0);
  const badgeFloat = useSharedValue(0);

  useEffect(() => {
    if (shouldReduceMotion) {
      floatY.value = 0;
      badgeFloat.value = 0;
      return;
    }
    floatY.value = withRepeat(
      withSequence(
        withTiming(-8, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2200, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
    badgeFloat.value = withRepeat(
      withSequence(
        withTiming(6, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
        withTiming(-2, { duration: 2600, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [shouldReduceMotion, floatY, badgeFloat]);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }],
  }));

  const badgeStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: badgeFloat.value }],
  }));

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Animated.View style={[StyleSheet.absoluteFill, cardStyle]}>
        <Svg width={size} height={size} viewBox="0 0 220 220" fill="none">
          <Defs>
            <LinearGradient id="heroOrb" x1="20" y1="20" x2="200" y2="200" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#6C4DFF" stopOpacity={0.28} />
              <Stop offset="100%" stopColor="#3B82F6" stopOpacity={0.08} />
            </LinearGradient>
            <LinearGradient id="docSheet" x1="56" y1="30" x2="164" y2="188" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FFFFFF" />
              <Stop offset="100%" stopColor="#EEF2FF" />
            </LinearGradient>
            <LinearGradient id="headerBand" x1="68" y1="48" x2="152" y2="76" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#6C4DFF" />
              <Stop offset="100%" stopColor="#3B82F6" />
            </LinearGradient>
          </Defs>

          <Circle cx="110" cy="110" r="88" fill="url(#heroOrb)" />
          <Circle cx="110" cy="110" r="68" stroke="#A78BFA" strokeOpacity={0.25} strokeDasharray="6 6" strokeWidth={1.5} />

          {/* Back 3D card layer */}
          <Rect
            x="66"
            y="42"
            width="104"
            height="142"
            rx="16"
            fill="#6C4DFF"
            fillOpacity={0.22}
            transform="rotate(7 118 113)"
          />

          {/* Primary Resume Card */}
          <Rect x="54" y="34" width="108" height="148" rx="16" fill="url(#docSheet)" stroke="#CBD5E1" strokeWidth={1} />
          <Rect x="68" y="48" width="80" height="24" rx="8" fill="url(#headerBand)" />
          <Circle cx="80" cy="60" r="6" fill="#FFFFFF" fillOpacity={0.9} />
          <Rect x="92" y="55" width="42" height="4" rx="2" fill="#FFFFFF" />
          <Rect x="92" y="62" width="28" height="3" rx="1.5" fill="#E0E7FF" />

          {/* Body lines */}
          <Rect x="68" y="84" width="46" height="5" rx="2.5" fill="#6C4DFF" fillOpacity={0.85} />
          <Rect x="68" y="95" width="80" height="4" rx="2" fill="#94A3B8" fillOpacity={0.55} />
          <Rect x="68" y="104" width="70" height="4" rx="2" fill="#94A3B8" fillOpacity={0.45} />

          {/* Skill chips inside document */}
          <Rect x="68" y="120" width="32" height="12" rx="6" fill="#EDE9FE" />
          <Rect x="104" y="120" width="40" height="12" rx="6" fill="#DBEAFE" />
          <Rect x="68" y="138" width="46" height="12" rx="6" fill="#D1FAE5" />

          {/* Bottom progress bar */}
          <Rect x="68" y="160" width="80" height="6" rx="3" fill="#E2E8F0" />
          <Rect x="68" y="160" width="60" height="6" rx="3" fill="#10B981" />
        </Svg>
      </Animated.View>

      {/* Floating AI Sparkle + Match Chip */}
      <Animated.View style={[StyleSheet.absoluteFill, badgeStyle]} pointerEvents="none">
        <Svg width={size} height={size} viewBox="0 0 220 220" fill="none">
          <Rect x="132" y="142" width="58" height="28" rx="14" fill="#0F172A" stroke="#6C4DFF" strokeWidth={1.5} />
          <Circle cx="146" cy="156" r="6" fill="#10B981" />
          <Rect x="157" y="153" width="22" height="5" rx="2.5" fill="#F8FAFC" />

          <Circle cx="46" cy="70" r="16" fill="#6C4DFF" />
          <Path
            d="M46 60C46.8 65.2 49.8 68.2 55 69C49.8 69.8 46.8 72.8 46 78C45.2 72.8 42.2 69.8 37 69C42.2 68.2 45.2 65.2 46 60Z"
            fill="#FFFFFF"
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
