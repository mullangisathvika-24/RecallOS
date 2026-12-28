import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card, PrimaryButton } from '@/components/ui';
import { theme } from '@/theme';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <View style={styles.container}>
        <Card style={styles.card}>
          <Text style={styles.label}>SYS · ERROR</Text>
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.body}>{this.state.message}</Text>
          <PrimaryButton label="Try again" onPress={this.handleReset} />
        </Card>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.canvas,
    padding: theme.spacing.pageMargin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    gap: theme.spacing.sm,
  },
  label: {
    ...theme.typography.monoSm,
    color: theme.colors.error,
  },
  title: {
    ...theme.typography.headlineMd,
    color: theme.colors.inkPrimary,
  },
  body: {
    ...theme.typography.bodySm,
    color: theme.colors.inkSecondary,
    paddingBottom: theme.spacing.xs,
  },
});
