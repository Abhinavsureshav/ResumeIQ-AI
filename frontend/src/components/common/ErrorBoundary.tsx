import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { NetworkErrorIllustration } from '@/components/illustrations';
import { FontFamilies, Palette, Radii, Spacing } from '@/theme/tokens';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected interface error occurred.',
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <NetworkErrorIllustration size={150} />
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.message}>{this.state.errorMessage}</Text>
          <Pressable
            onPress={this.handleReset}
            accessibilityRole="button"
            accessibilityLabel="Reload application view"
            style={styles.button}
          >
            <Text style={styles.buttonText}>Try Again</Text>
          </Pressable>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.darkBg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxl,
  },
  title: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 22,
    color: '#F8FAFC',
    marginTop: Spacing.lg,
    textAlign: 'center',
  },
  message: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 14,
    color: '#94A3B8',
    marginTop: Spacing.sm,
    textAlign: 'center',
    lineHeight: 21,
  },
  button: {
    marginTop: Spacing.xl,
    backgroundColor: Palette.primary,
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.md,
    borderRadius: Radii.pill,
    minHeight: 48,
    justifyContent: 'center',
  },
  buttonText: {
    fontFamily: FontFamilies.bodySemiBold,
    color: '#FFFFFF',
    fontSize: 15,
  },
});
