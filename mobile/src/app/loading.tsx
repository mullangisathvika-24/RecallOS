import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMarkIcon } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { theme } from '@/theme';

export default function LoadingScreen() {
  const router = useRouter();
  const { memories, refreshMemories } = useApp();
  const [progress, setProgress] = useState(32);

  useEffect(() => {
    let active = true;
    const stepTimer = setInterval(() => {
      setProgress((prev) => (prev >= 92 ? 92 : prev + 16));
    }, 180);

    (async () => {
      const ok = await refreshMemories();
      if (!active) return;
      setProgress(100);
      setTimeout(() => {
        if (!active) return;
        router.replace(ok ? '/(tabs)/memory' : '/offline');
      }, 220);
    })();

    return () => {
      active = false;
      clearInterval(stepTimer);
    };
  }, [refreshMemories, router]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.spacer} />

        <View style={styles.centerBlock}>
          <View style={styles.brandBlock}>
            <View style={styles.logoCard}>
              <BrandMarkIcon size={26} />
            </View>
            <Text style={styles.brandName}>RecallOS</Text>
          </View>

          <View style={styles.progressSection}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
            <View style={styles.progressLabels}>
              <Text style={styles.progressLabel}>Index hydration</Text>
              <Text style={styles.progressPercent}>{progress}%</Text>
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <ActivityIndicator size="small" color={theme.colors.forestGreen} />
          <Text style={styles.footerText}>
            Restoring local index... {memories.length} memories
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.canvas,
  },
  container: {
    flex: 1,
    paddingHorizontal: theme.spacing.pageMargin,
    paddingVertical: theme.spacing.xl,
    justifyContent: 'space-between',
  },
  spacer: {
    height: 16,
  },
  centerBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.lg,
    paddingHorizontal: theme.spacing.md,
  },
  brandBlock: {
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  logoCard: {
    width: 56,
    height: 56,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderBottomWidth: 2,
    backgroundColor: theme.colors.surfaceCard,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.card,
  },
  brandName: {
    ...theme.typography.headlineMd,
    color: theme.colors.inkPrimary,
  },
  progressSection: {
    width: '100%',
    maxWidth: 260,
    gap: theme.spacing.sm,
  },
  progressTrack: {
    width: '100%',
    height: 6,
    backgroundColor: theme.colors.surfacePanel,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.forestGreen,
    borderRadius: theme.radius.full,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    ...theme.typography.bodySm,
    color: theme.colors.inkSecondary,
  },
  progressPercent: {
    ...theme.typography.monoSm,
    color: theme.colors.forestGreen,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  footerText: {
    ...theme.typography.monoSm,
    color: theme.colors.inkSecondary,
  },
});
