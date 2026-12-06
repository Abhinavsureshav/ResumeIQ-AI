import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { useMotionConfig } from '@/hooks/useMotionConfig';
import { useAppTheme } from '@/theme';
import { FontFamilies } from '@/theme/tokens';
import { getScoreColor } from '@/utils/analysisHelpers';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface AnimatedCircularGaugeProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  subtitle?: string;
}

export function AnimatedCircularGauge({
  score,
  size = 164,
  strokeWidth = 14,
  subtitle = 'Est. Match',
}: AnimatedCircularGaugeProps) {
  const { colors } = useAppTheme();
  const { shouldReduceMotion } = useMotionConfig();

  const clamped = Math.max(0, Math.min(100, Number.isFinite(score) ? score : 0));
  const [displayValue, setDisplayValue] = useState(shouldReduceMotion ? Math.round(clamped) : 0);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = useSharedValue(shouldReduceMotion ? clamped / 100 : 0);

  const accentColor = getScoreColor(clamped);

  useEffect(() => {
    if (shouldReduceMotion) {
      progress.value = clamped / 100;
      return;
    }

    progress.value = withTiming(clamped / 100, {
      duration: 950,
      easing: Easing.out(Easing.cubic),
    });

    const duration = 900;
    const start = Date.now();
    let frameId: number;

    const tick = () => {
      const elapsed = Date.now() - start;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayValue(Math.round(clamped * eased));
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [clamped, shouldReduceMotion, progress]);

  const renderedValue = shouldReduceMotion ? Math.round(clamped) : displayValue;

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }));

  return (
    <View
      style={[styles.wrapper, { width: size, height: size }]}
      accessibilityLabel={`Estimated resume match score ${Math.round(clamped)} percent`}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Defs>
          <LinearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={accentColor} />
            <Stop offset="100%" stopColor="#6C4DFF" />
          </LinearGradient>
        </Defs>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.surfaceElevated}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#gaugeGrad)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          animatedProps={animatedProps}
          strokeLinecap="round"
          fill="none"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>

      <View style={styles.centerLabel}>
        <Text style={[styles.scoreNumber, { color: colors.text }]}>{renderedValue}%</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerLabel: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreNumber: {
    fontFamily: FontFamilies.headingExtraBold,
    fontSize: 34,
    lineHeight: 38,
  },
  subtitle: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 12,
    marginTop: 2,
  },
});
