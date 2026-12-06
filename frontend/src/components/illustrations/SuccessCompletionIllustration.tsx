import LottieView from 'lottie-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useMotionConfig } from '@/hooks/useMotionConfig';

interface Props {
  size?: number;
}

export function SuccessCompletionIllustration({ size = 84 }: Props) {
  const { shouldReduceMotion } = useMotionConfig();

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <LottieView
        source={require('@/assets/lottie/success-check.json')}
        autoPlay={!shouldReduceMotion}
        loop={false}
        progress={shouldReduceMotion ? 1 : undefined}
        style={{ width: size, height: size }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
