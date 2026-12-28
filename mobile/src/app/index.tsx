import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api } from '@/api';
import { BrandMarkIcon } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { APP_VERSION, theme } from '@/theme';

export default function BrandMarkScreen() {
  const router = useRouter();
  const { hydrated, user, refreshMemories } = useApp();
  const [statusLabel, setStatusLabel] = useState('Initializing');

  useEffect(() => {
    if (!hydrated) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled) return;
      if (!user) {
        router.replace('/login');
        return;
      }

      setStatusLabel('Checking backend');
      try {
        await api.health();
        await refreshMemories();
        if (!cancelled) {
          router.replace('/(tabs)/memory');
        }
      } catch {
        if (!cancelled) {
          router.replace('/offline');
        }
      }
    }, 650);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [hydrated, user, refreshMemories, router]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.topRow}>
          <Text style={styles.monoMeta}>SYS · 01</Text>
          <Text style={styles.monoMeta}>{statusLabel}</Text>
        </View>

        <Pressable
          onPress={() => router.replace(user ? '/(tabs)/memory' : '/login')}
          accessibilityRole="button"
          accessibilityLabel="Continue to RecallOS"
          style={styles.centerBlock}
        >
          <View style={styles.logoCard}>
            <BrandMarkIcon size={36} />
          </View>
          <View style={styles.titleBlock}>
            <Text style={styles.headline}>RecallOS</Text>
            <Text style={styles.subtitle}>Personal memory index &amp; study notebook</Text>
          </View>
        </Pressable>

        <View style={styles.footer}>
          <View style={styles.versionBadge}>
            <Text style={styles.monoMeta}>{APP_VERSION}</Text>
          </View>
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
    paddingVertical: theme.spacing.lg,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  monoMeta: {
    ...theme.typography.monoSm,
    color: theme.colors.inkSecondary,
  },
  centerBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.xl,
  },
  logoCard: {
    width: 80,
    height: 80,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderBottomWidth: 2,
    backgroundColor: theme.colors.surfaceCard,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.card,
  },
  titleBlock: {
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  headline: {
    ...theme.typography.headlineLg,
    color: theme.colors.inkPrimary,
  },
  subtitle: {
    ...theme.typography.bodySm,
    color: theme.colors.inkSecondary,
    textAlign: 'center',
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.hairline,
    paddingTop: theme.spacing.md,
    alignItems: 'center',
  },
  versionBadge: {
    backgroundColor: theme.colors.surfacePanel,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
});
