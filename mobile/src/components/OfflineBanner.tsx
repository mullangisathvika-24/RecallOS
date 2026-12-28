import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useApp } from '@/context/AppContext';
import { theme } from '@/theme';

export function OfflineBanner() {
  const { isOffline, refreshMemories } = useApp();
  const [retrying, setRetrying] = useState(false);

  if (!isOffline) return null;

  const handleRetry = async () => {
    setRetrying(true);
    await refreshMemories();
    setRetrying(false);
  };

  return (
    <View style={styles.banner} accessibilityRole="alert">
      <Text style={styles.text} numberOfLines={1}>
        Backend unreachable. Showing cached data.
      </Text>
      <Pressable
        onPress={() => void handleRetry()}
        disabled={retrying}
        accessibilityRole="button"
        style={styles.retryButton}
      >
        <Text style={styles.retryText}>{retrying ? 'Checking...' : 'Retry'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: theme.colors.amberTint,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.amberAccent,
    paddingHorizontal: theme.spacing.pageMargin,
    paddingVertical: theme.spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  text: {
    ...theme.typography.monoSm,
    color: theme.colors.onAmberTint,
    flex: 1,
  },
  retryButton: {
    minHeight: 32,
    paddingHorizontal: theme.spacing.sm,
    justifyContent: 'center',
  },
  retryText: {
    ...theme.typography.labelSm,
    color: theme.colors.forestGreen,
    textDecorationLine: 'underline',
  },
});
