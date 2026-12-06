import { useReducedMotion } from 'react-native-reanimated';

import { useAppState } from '@/hooks/useAppState';

export function useMotionConfig() {
  const systemReducedMotion = useReducedMotion();
  const { settings } = useAppState();

  const shouldReduceMotion = Boolean(systemReducedMotion) || !settings.animationsEnabled;

  return {
    shouldReduceMotion,
    animationsEnabled: !shouldReduceMotion,
    systemReducedMotion: Boolean(systemReducedMotion),
  };
}
