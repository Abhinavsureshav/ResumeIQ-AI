import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useHaptics } from '@/hooks/useHaptics';
import { useMotionConfig } from '@/hooks/useMotionConfig';
import { useAppTheme } from '@/theme';
import { FontFamilies, Palette, Radii, Spacing } from '@/theme/tokens';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';

interface MotionButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function MotionButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  icon,
  style,
  accessibilityLabel,
}: MotionButtonProps) {
  const { colors } = useAppTheme();
  const { shouldReduceMotion } = useMotionConfig();
  const { impactLight } = useHaptics();
  const scale = useSharedValue(1);
  const [isPressed, setIsPressed] = useState(false);

  const isDisabled = disabled || loading;

  useEffect(() => {
    if (shouldReduceMotion) {
      scale.value = 1;
      return;
    }
    scale.value = withSpring(isPressed && !isDisabled ? 0.97 : 1, {
      damping: 16,
      stiffness: 320,
    });
  }, [isPressed, isDisabled, shouldReduceMotion, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (isDisabled || shouldReduceMotion) return;
    setIsPressed(true);
  };

  const handlePressOut = () => {
    setIsPressed(false);
  };

  const handlePress = () => {
    if (isDisabled) return;
    impactLight();
    onPress();
  };

  const textColor =
    variant === 'primary' || variant === 'danger'
      ? '#FFFFFF'
      : variant === 'secondary'
        ? colors.primary
        : variant === 'outline'
          ? colors.text
          : colors.primary;

  const content = (
    <View style={styles.innerRow}>
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <>
          {icon ? <View style={styles.iconWrap}>{icon}</View> : null}
          <Text style={[styles.label, { color: textColor }]} numberOfLines={1}>
            {label}
          </Text>
        </>
      )}
    </View>
  );

  if (variant === 'primary') {
    return (
      <AnimatedPressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || label}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        style={[
          styles.touchable,
          animStyle,
          isDisabled && styles.disabled,
          style,
        ]}
      >
        <LinearGradient
          colors={[Palette.primary, Palette.accentBlue]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientFill}
        >
          {content}
        </LinearGradient>
      </AnimatedPressable>
    );
  }

  const backgroundColor =
    variant === 'secondary'
      ? colors.primarySoft
      : variant === 'danger'
        ? colors.error
        : variant === 'outline'
          ? colors.surface
          : 'transparent';

  const borderWidth = variant === 'outline' ? 1 : 0;
  const borderColor = variant === 'outline' ? colors.cardBorder : 'transparent';

  return (
    <AnimatedPressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[
        styles.touchable,
        styles.solidFill,
        { backgroundColor, borderWidth, borderColor },
        animStyle,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {content}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  touchable: {
    borderRadius: Radii.md,
    overflow: 'hidden',
    minHeight: 52,
  },
  gradientFill: {
    minHeight: 52,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  solidFill: {
    minHeight: 52,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    marginRight: Spacing.sm,
  },
  label: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 15,
    letterSpacing: 0.1,
  },
  disabled: {
    opacity: 0.45,
  },
});
