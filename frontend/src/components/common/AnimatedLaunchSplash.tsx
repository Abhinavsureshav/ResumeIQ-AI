import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { LogoMark } from '@/components/illustrations';
import { useMotionConfig } from '@/hooks/useMotionConfig';
import { FontFamilies, Palette, Spacing } from '@/theme/tokens';

interface AnimatedLaunchSplashProps {
  onFinish: () => void;
}

export function AnimatedLaunchSplash({ onFinish }: AnimatedLaunchSplashProps) {
  const { shouldReduceMotion } = useMotionConfig();
  const containerOpacity = useSharedValue(1);
  const logoScale = useSharedValue(shouldReduceMotion ? 1 : 0.72);
  const logoOpacity = useSharedValue(shouldReduceMotion ? 1 : 0);
  const glowScale = useSharedValue(shouldReduceMotion ? 1 : 0.65);
  const textOpacity = useSharedValue(shouldReduceMotion ? 1 : 0);
  const textTranslateY = useSharedValue(shouldReduceMotion ? 0 : 14);

  useEffect(() => {
    if (shouldReduceMotion) {
      const timer = setTimeout(onFinish, 500);
      return () => clearTimeout(timer);
    }

    logoOpacity.value = withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) });
    logoScale.value = withSpring(1, { damping: 14, stiffness: 180 });
    glowScale.value = withSequence(
      withTiming(1.15, { duration: 650, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: 500, easing: Easing.inOut(Easing.sin) })
    );
    textOpacity.value = withDelay(220, withTiming(1, { duration: 420 }));
    textTranslateY.value = withDelay(
      220,
      withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) })
    );

    const fadeTimer = setTimeout(() => {
      containerOpacity.value = withTiming(0, { duration: 340, easing: Easing.in(Easing.quad) });
    }, 1280);

    const doneTimer = setTimeout(() => {
      onFinish();
    }, 1640);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [
    shouldReduceMotion,
    onFinish,
    containerOpacity,
    logoScale,
    logoOpacity,
    glowScale,
    textOpacity,
    textTranslateY,
  ]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
  }));

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    transform: [{ scale: glowScale.value }],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textTranslateY.value }],
  }));

  return (
    <Animated.View style={[styles.overlay, containerStyle]} pointerEvents="none">
      <LinearGradient
        colors={['#0F172A', '#1E1B4B', '#0F172A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <Animated.View style={[styles.glowOrb, glowStyle]} />

      <View style={styles.centerContent}>
        <Animated.View style={[styles.logoWrap, logoStyle]}>
          <LogoMark size={92} />
        </Animated.View>

        <Animated.View style={[styles.textBlock, textStyle]}>
          <Text style={styles.title}>ResumeIQ AI</Text>
          <Text style={styles.tagline}>Your Career. Intelligently Optimized.</Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowOrb: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(108, 77, 255, 0.22)',
  },
  centerContent: {
    alignItems: 'center',
    paddingHorizontal: Spacing.xxl,
  },
  logoWrap: {
    marginBottom: Spacing.xl,
  },
  textBlock: {
    alignItems: 'center',
  },
  title: {
    fontFamily: FontFamilies.headingExtraBold,
    fontSize: 30,
    color: '#F8FAFC',
    letterSpacing: -0.5,
  },
  tagline: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 14,
    color: Palette.secondary,
    marginTop: Spacing.xs,
    letterSpacing: 0.2,
  },
});
