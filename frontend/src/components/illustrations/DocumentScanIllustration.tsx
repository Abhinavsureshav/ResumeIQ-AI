import LottieView from 'lottie-react-native';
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
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useMotionConfig } from '@/hooks/useMotionConfig';

interface Props {
  size?: number;
}

export function DocumentScanIllustration({ size = 240 }: Props) {
  const { shouldReduceMotion } = useMotionConfig();
  const beamY = useSharedValue(36);
  const floatY = useSharedValue(0);
  const ringScale = useSharedValue(0.96);

  useEffect(() => {
    if (shouldReduceMotion) {
      beamY.value = 96;
      floatY.value = 0;
      ringScale.value = 1;
      return;
    }
    beamY.value = withRepeat(
      withSequence(
        withTiming(162, { duration: 1550, easing: Easing.inOut(Easing.quad) }),
        withTiming(40, { duration: 1550, easing: Easing.inOut(Easing.quad) })
      ),
      -1,
      false
    );
    floatY.value = withRepeat(
      withSequence(
        withTiming(-6, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
    ringScale.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.96, { duration: 1600, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [shouldReduceMotion, beamY, floatY, ringScale]);

  const docStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }],
  }));

  const beamStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (beamY.value / 220) * size }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
  }));

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {/* Pulsating Lottie AI Rings */}
      <Animated.View style={[StyleSheet.absoluteFill, ringStyle]} pointerEvents="none">
        <LottieView
          source={require('@/assets/lottie/ai-pulse.json')}
          autoPlay={!shouldReduceMotion}
          loop={!shouldReduceMotion}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Orbital Sparkles */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <LottieView
          source={require('@/assets/lottie/floating-particles.json')}
          autoPlay={!shouldReduceMotion}
          loop={!shouldReduceMotion}
          style={StyleSheet.absoluteFill}
        />
      </View>

      {/* Floating Resume Sheet */}
      <Animated.View style={[StyleSheet.absoluteFill, docStyle]} pointerEvents="none">
        <Svg width={size} height={size} viewBox="0 0 220 220" fill="none">
          <Defs>
            <LinearGradient id="scanCardBg" x1="56" y1="36" x2="164" y2="184" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FFFFFF" />
              <Stop offset="100%" stopColor="#EEF2FF" />
            </LinearGradient>
          </Defs>
          <Rect x="62" y="38" width="96" height="138" rx="16" fill="url(#scanCardBg)" stroke="#8B5CF6" strokeWidth={1.6} />
          <Rect x="76" y="54" width="44" height="8" rx="4" fill="#6C4DFF" />
          <Rect x="76" y="70" width="68" height="5" rx="2.5" fill="#94A3B8" fillOpacity={0.6} />
          <Rect x="76" y="82" width="56" height="5" rx="2.5" fill="#94A3B8" fillOpacity={0.45} />
          <Rect x="76" y="100" width="32" height="12" rx="6" fill="#DDD6FE" />
          <Rect x="112" y="100" width="32" height="12" rx="6" fill="#DBEAFE" />
          <Rect x="76" y="120" width="68" height="5" rx="2.5" fill="#94A3B8" fillOpacity={0.5} />
          <Rect x="76" y="132" width="60" height="5" rx="2.5" fill="#94A3B8" fillOpacity={0.45} />
          <Rect x="76" y="148" width="48" height="8" rx="4" fill="#10B981" fillOpacity={0.8} />
        </Svg>
      </Animated.View>

      {/* Scanning Laser Beam */}
      <Animated.View
        style={[
          styles.beamContainer,
          { width: size * 0.56 },
          beamStyle,
        ]}
        pointerEvents="none"
      >
        <View style={styles.beamGlow} />
        <View style={styles.beamCore} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  beamContainer: {
    position: 'absolute',
    top: 0,
    alignItems: 'center',
  },
  beamGlow: {
    height: 16,
    width: '100%',
    backgroundColor: 'rgba(108, 77, 255, 0.22)',
    borderRadius: 8,
  },
  beamCore: {
    position: 'absolute',
    top: 7,
    height: 3,
    width: '100%',
    backgroundColor: '#38BDF8',
    borderRadius: 2,
    shadowColor: '#38BDF8',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 8,
    elevation: 6,
  },
});
