import { useRouter } from 'expo-router';
import { ArrowRight, Check } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import {
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MotionButton } from '@/components/common';
import {
  CareerGrowthIllustration,
  FloatingResumeIllustration,
  JobMatchIllustration,
} from '@/components/illustrations';
import { useAppState } from '@/hooks/useAppState';
import { useHaptics } from '@/hooks/useHaptics';
import { useMotionConfig } from '@/hooks/useMotionConfig';
import { useAppTheme } from '@/theme';
import { FontFamilies, Palette, Radii, Spacing } from '@/theme/tokens';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface SlideConfig {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  renderIllustration: () => React.ReactNode;
}

const SLIDES: SlideConfig[] = [
  {
    id: 'understand',
    eyebrow: 'EVIDENCE-FIRST INTELLIGENCE',
    title: 'Understand Your Resume',
    description:
      'Analyze structure, section clarity, and authentic evidence across your PDF or Word resume without guesswork.',
    renderIllustration: () => <FloatingResumeIllustration size={230} />,
  },
  {
    id: 'match',
    eyebrow: 'PRECISION ALIGNMENT',
    title: 'Match Your Dream Job',
    description:
      'Compare your background against essential and desirable job requirements while keeping eligibility checks distinct.',
    renderIllustration: () => <JobMatchIllustration size={230} />,
  },
  {
    id: 'unlock',
    eyebrow: 'HONEST CAREER GROWTH',
    title: 'Unlock Your Potential',
    description:
      'Receive transparent skill gap insights and practical recommendations grounded strictly in your real experience.',
    renderIllustration: () => <CareerGrowthIllustration size={230} />,
  },
];

function PaginationDot({
  index,
  scrollX,
  activeColor,
  inactiveColor,
}: {
  index: number;
  scrollX: SharedValue<number>;
  activeColor: string;
  inactiveColor: string;
}) {
  const animStyle = useAnimatedStyle(() => {
    const inputRange = [
      (index - 1) * SCREEN_WIDTH,
      index * SCREEN_WIDTH,
      (index + 1) * SCREEN_WIDTH,
    ];
    const width = interpolate(scrollX.value, inputRange, [8, 28, 8], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.value, inputRange, [0.4, 1, 0.4], Extrapolation.CLAMP);
    return {
      width,
      opacity,
      backgroundColor: width > 14 ? activeColor : inactiveColor,
    };
  });

  return <Animated.View style={[styles.dot, animStyle]} />;
}

function SlideItem({
  slide,
  index,
  scrollX,
  shouldReduceMotion,
}: {
  slide: SlideConfig;
  index: number;
  scrollX: SharedValue<number>;
  shouldReduceMotion: boolean;
}) {
  const { colors } = useAppTheme();

  const illustrationStyle = useAnimatedStyle(() => {
    if (shouldReduceMotion) return {};
    const inputRange = [
      (index - 1) * SCREEN_WIDTH,
      index * SCREEN_WIDTH,
      (index + 1) * SCREEN_WIDTH,
    ];
    const translateX = interpolate(scrollX.value, inputRange, [36, 0, -36], Extrapolation.CLAMP);
    const scale = interpolate(scrollX.value, inputRange, [0.88, 1, 0.88], Extrapolation.CLAMP);
    return {
      transform: [{ translateX }, { scale }],
    };
  });

  return (
    <View style={[styles.slide, { width: SCREEN_WIDTH }]}>
      <Animated.View style={[styles.illustrationBox, illustrationStyle]}>
        {slide.renderIllustration()}
      </Animated.View>

      <View style={styles.copyBox}>
        <Text style={[styles.eyebrow, { color: colors.primary }]}>{slide.eyebrow}</Text>
        <Text style={[styles.title, { color: colors.text }]}>{slide.title}</Text>
        <Text style={[styles.description, { color: colors.textSecondary }]}>
          {slide.description}
        </Text>
      </View>
    </View>
  );
}

export default function OnboardingScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { updateSettings, authStrategy } = useAppState();
  const { selection, notifySuccess } = useHaptics();
  const { shouldReduceMotion } = useMotionConfig();

  const scrollRef = useRef<Animated.ScrollView>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollX = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  const handleMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    if (idx !== activeIndex) {
      setActiveIndex(idx);
    }
  };

  const completeOnboarding = async () => {
    notifySuccess();
    await updateSettings({ onboardingCompleted: true });
    router.replace(authStrategy === 'none' ? '/login' : '/(tabs)');
  };

  const handleNext = () => {
    selection();
    if (activeIndex < SLIDES.length - 1) {
      const nextIndex = activeIndex + 1;
      setActiveIndex(nextIndex);
      const scrollTarget = scrollRef.current as unknown as {
        scrollTo?: (options: { x: number; animated?: boolean }) => void;
      } | null;
      scrollTarget?.scrollTo?.({
        x: nextIndex * SCREEN_WIDTH,
        animated: !shouldReduceMotion,
      });
    } else {
      completeOnboarding();
    }
  };

  const isLast = activeIndex === SLIDES.length - 1;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.topBar}>
        <View style={styles.brandPill}>
          <View style={styles.brandDot} />
          <Text style={[styles.brandText, { color: colors.text }]}>ResumeIQ AI</Text>
        </View>

        {!isLast ? (
          <Pressable
            onPress={completeOnboarding}
            accessibilityRole="button"
            accessibilityLabel="Skip onboarding"
            style={styles.skipButton}
          >
            <Text style={[styles.skipText, { color: colors.textSecondary }]}>Skip</Text>
          </Pressable>
        ) : (
          <View style={styles.skipButton} />
        )}
      </View>

      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onMomentumScrollEnd={handleMomentumEnd}
        bounces={false}
        style={styles.pager}
      >
        {SLIDES.map((slide, index) => (
          <SlideItem
            key={slide.id}
            slide={slide}
            index={index}
            scrollX={scrollX}
            shouldReduceMotion={shouldReduceMotion}
          />
        ))}
      </Animated.ScrollView>

      <View style={styles.footer}>
        <View style={styles.dotsRow}>
          {SLIDES.map((slide, index) => (
            <PaginationDot
              key={slide.id}
              index={index}
              scrollX={scrollX}
              activeColor={Palette.primary}
              inactiveColor={colors.textMuted}
            />
          ))}
        </View>

        <MotionButton
          label={isLast ? 'Get Started' : 'Next'}
          onPress={handleNext}
          icon={
            isLast ? (
              <Check size={18} color="#FFFFFF" strokeWidth={2.5} />
            ) : (
              <ArrowRight size={18} color="#FFFFFF" />
            )
          }
          accessibilityLabel={isLast ? 'Get Started with ResumeIQ AI' : 'Next onboarding step'}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Palette.primary,
  },
  brandText: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 16,
  },
  skipButton: {
    minWidth: 48,
    minHeight: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  skipText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 14,
  },
  pager: {
    flex: 1,
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxl,
  },
  illustrationBox: {
    marginBottom: Spacing.xxl,
  },
  copyBox: {
    alignItems: 'center',
    maxWidth: 340,
  },
  eyebrow: {
    fontFamily: FontFamilies.bodyBold,
    fontSize: 11,
    letterSpacing: 1.3,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  title: {
    fontFamily: FontFamilies.headingExtraBold,
    fontSize: 28,
    lineHeight: 34,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  description: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
    gap: Spacing.xl,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: Radii.pill,
  },
});
