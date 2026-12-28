import { useRouter } from 'expo-router';
import { CloudOff, FileSearch } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api, API_BASE_URL } from '@/api';
import { Card, OfflineDiagram, PrimaryButton, SecondaryButton } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { theme } from '@/theme';

type ErrorTab = 'offline' | 'notfound';

export default function OfflineScreen() {
  const router = useRouter();
  const { refreshMemories, setOfflineBypass } = useApp();
  const [activeTab, setActiveTab] = useState<ErrorTab>('offline');
  const [retrying, setRetrying] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const handleRetry = async () => {
    setRetrying(true);
    setStatusNote(null);
    try {
      await api.health();
      await refreshMemories();
      setOfflineBypass(false);
      router.replace('/(tabs)/memory');
    } catch {
      setStatusNote(`Could not reach ${API_BASE_URL || 'configured backend'}.`);
    } finally {
      setRetrying(false);
    }
  };

  const handleUseCached = () => {
    setOfflineBypass(true);
    router.replace('/(tabs)/memory');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerBrand}>RecallOS</Text>
        </View>

        <View style={styles.body}>
          <View style={styles.segmented} accessibilityRole="tablist">
            <Pressable
              onPress={() => setActiveTab('offline')}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === 'offline' }}
              style={[
                styles.segmentTab,
                activeTab === 'offline' ? styles.segmentTabActive : styles.segmentTabInactive,
              ]}
            >
              <Text
                style={[
                  styles.segmentLabel,
                  activeTab === 'offline' ? styles.segmentLabelActive : styles.segmentLabelInactive,
                ]}
              >
                Offline
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setActiveTab('notfound')}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === 'notfound' }}
              style={[
                styles.segmentTab,
                activeTab === 'notfound' ? styles.segmentTabActive : styles.segmentTabInactive,
              ]}
            >
              <Text
                style={[
                  styles.segmentLabel,
                  activeTab === 'notfound' ? styles.segmentLabelActive : styles.segmentLabelInactive,
                ]}
              >
                404
              </Text>
            </Pressable>
          </View>

          {activeTab === 'offline' ? (
            <Card style={styles.cardContent}>
              <View style={styles.cardTopRow}>
                <View style={styles.codeBadge}>
                  <Text style={styles.codeBadgeText}>ERR_NETWORK_OFFLINE</Text>
                </View>
                <CloudOff size={20} color={theme.colors.amberAccent} strokeWidth={1.75} />
              </View>

              <View style={styles.diagramBox}>
                <OfflineDiagram />
              </View>

              <View style={styles.textBlock}>
                <Text style={styles.cardTitle}>Backend unreachable</Text>
                <Text style={styles.cardBody}>
                  {statusNote ??
                    `Ensure FastAPI is running at ${API_BASE_URL || 'EXPO_PUBLIC_API_URL'} on the same Wi-Fi network.`}
                </Text>
              </View>
            </Card>
          ) : (
            <Card style={styles.cardContent}>
              <View style={styles.cardTopRowRight}>
                <FileSearch size={20} color={theme.colors.inkSecondary} strokeWidth={1.75} />
              </View>
              <View style={styles.textBlock}>
                <Text style={styles.cardTitle}>Memory not found</Text>
                <Text style={styles.cardBody}>
                  The requested record is missing or was removed from the local index.
                </Text>
              </View>
            </Card>
          )}
        </View>

        <View style={styles.footer}>
          <PrimaryButton label="Retry connection" onPress={handleRetry} loading={retrying} />
          <SecondaryButton label="Use cached items" onPress={handleUseCached} />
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
  header: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.hairline,
    paddingBottom: theme.spacing.sm,
  },
  headerBrand: {
    ...theme.typography.headlineMd,
    color: theme.colors.inkPrimary,
  },
  body: {
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.lg,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surfacePanel,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.default,
    padding: theme.spacing.xs,
    gap: theme.spacing.xs,
  },
  segmentTab: {
    flex: 1,
    minHeight: theme.spacing.touchMin,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentTabActive: {
    backgroundColor: theme.colors.amberTint,
    borderColor: theme.colors.amberAccent,
  },
  segmentTabInactive: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  segmentLabel: {
    ...theme.typography.labelSm,
  },
  segmentLabelActive: {
    color: theme.colors.onAmberTint,
  },
  segmentLabelInactive: {
    color: theme.colors.inkSecondary,
  },
  cardContent: {
    gap: theme.spacing.md,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTopRowRight: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  codeBadge: {
    backgroundColor: theme.colors.amberTint,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.xs,
  },
  codeBadgeText: {
    ...theme.typography.monoSm,
    color: theme.colors.onAmberTint,
  },
  diagramBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.canvas,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.sm,
  },
  textBlock: {
    gap: theme.spacing.xs,
  },
  cardTitle: {
    ...theme.typography.headlineMd,
    color: theme.colors.inkPrimary,
  },
  cardBody: {
    ...theme.typography.bodySm,
    color: theme.colors.inkSecondary,
  },
  footer: {
    gap: theme.spacing.sm,
    paddingBottom: theme.spacing.sm,
  },
});
