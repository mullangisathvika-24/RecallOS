import { useRouter } from 'expo-router';
import { ArrowLeft, ChevronRight, X } from 'lucide-react-native';
import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api, API_BASE_URL } from '@/api';
import {
  Card,
  DestructiveButton,
  IconButton,
  PrimaryButton,
} from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { APP_VERSION, theme } from '@/theme';

interface InfoDialogState {
  title: string;
  body: string;
  canDrain?: boolean;
}

export default function AccountScreen() {
  const router = useRouter();
  const { user, signOut, memories } = useApp();
  const [dialog, setDialog] = useState<InfoDialogState | null>(null);
  const [drainResult, setDrainResult] = useState<string | null>(null);

  const handleLogout = async () => {
    await signOut();
    router.replace('/login');
  };

  const handleDrain = async () => {
    setDrainResult('Draining...');
    try {
      const res = await api.drainEmbeddings();
      setDrainResult(
        `Processed ${res.processed}: ${res.completed} completed, ${res.retried} retried, ${res.failed} failed.`
      );
    } catch {
      setDrainResult('Could not reach backend to drain embeddings.');
    }
  };

  const openInfo = (title: string, body: string, canDrain = false) => {
    setDrainResult(null);
    setDialog({ title, body, canDrain });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <IconButton onPress={() => router.back()} accessibilityLabel="Back to Feed">
          <ArrowLeft size={20} color={theme.colors.inkPrimary} strokeWidth={1.75} />
        </IconButton>
        <Text style={styles.headline}>Account</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Card style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{user?.initials ?? 'MK'}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.name ?? 'Mira Kapoor'}</Text>
            <Text style={styles.profileEmail}>
              {user?.email ?? 'mira@recallos.local'}
            </Text>
          </View>
        </Card>

        <View style={styles.groupCard}>
          <SettingsRow
            label="Workspace Profile"
            onPress={() =>
              openInfo(
                'Workspace Profile',
                `Backend URL: ${API_BASE_URL || 'Not configured'}\nIndexed memories: ${memories.length}`,
                true
              )
            }
          />
          <SettingsRow
            label="Preferences"
            borderTop
            onPress={() =>
              openInfo(
                'Preferences',
                'Theme: Editorial Paper (Light)\nDefault search mode: Hybrid\nLocal cache: Enabled'
              )
            }
          />
        </View>

        <View style={styles.groupCard}>
          <SettingsRow
            label="Rate RecallOS"
            onPress={() =>
              openInfo(
                'Rate RecallOS',
                'RecallOS is a local-first personal memory engine running on your own hardware.'
              )
            }
          />
          <SettingsRow
            label="Report an issue / Feedback"
            borderTop
            onPress={() =>
              openInfo(
                'Report an issue',
                `Include app version (${APP_VERSION}) and backend URL (${API_BASE_URL || 'unset'}) when logging an issue.`
              )
            }
          />
          <SettingsRow
            label="Help & FAQ"
            borderTop
            onPress={() =>
              openInfo(
                'Help & FAQ',
                'RecallOS connects to your local FastAPI backend over Wi-Fi using EXPO_PUBLIC_API_URL in mobile/.env.'
              )
            }
          />
        </View>

        <View style={styles.groupCard}>
          <SettingsRow
            label="Privacy Policy"
            onPress={() =>
              openInfo(
                'Privacy Policy',
                'All memories, embeddings, habits, and lesson logs stay on your local machine and PostgreSQL instance. Zero third-party telemetry.'
              )
            }
          />
          <SettingsRow
            label="Terms of Service"
            borderTop
            onPress={() =>
              openInfo(
                'Terms of Service',
                'Local-first personal software. You own 100% of your stored memories and data.'
              )
            }
          />
          <View style={styles.buildRow}>
            <Text style={styles.buildLabel}>Build</Text>
            <Text style={styles.buildValue}>RecallOS {APP_VERSION}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <DestructiveButton label="Log out" onPress={handleLogout} />
      </View>

      <Modal
        visible={dialog !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setDialog(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{dialog?.title}</Text>
              <IconButton onPress={() => setDialog(null)} accessibilityLabel="Close">
                <X size={18} color={theme.colors.inkPrimary} strokeWidth={1.75} />
              </IconButton>
            </View>
            <Text style={styles.modalBody}>{dialog?.body}</Text>
            {drainResult ? <Text style={styles.drainText}>{drainResult}</Text> : null}
            {dialog?.canDrain ? (
              <PrimaryButton label="Drain embeddings" onPress={() => void handleDrain()} />
            ) : null}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function SettingsRow({
  label,
  borderTop = false,
  onPress,
}: {
  label: string;
  borderTop?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.settingsRow,
        borderTop && styles.rowBorder,
        pressed && styles.rowPressed,
      ]}
    >
      <Text style={styles.rowLabel}>{label}</Text>
      <ChevronRight size={18} color={theme.colors.inkSecondary} strokeWidth={1.75} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.canvas,
  },
  header: {
    paddingHorizontal: theme.spacing.pageMargin,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headline: {
    ...theme.typography.headlineMd,
    color: theme.colors.inkPrimary,
  },
  headerSpacer: {
    width: theme.spacing.touchMin,
  },
  scrollContent: {
    padding: theme.spacing.pageMargin,
    gap: theme.spacing.md,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.amberAccent,
    borderWidth: 2,
    borderColor: theme.colors.amberTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...theme.typography.labelLg,
    color: theme.colors.onAmberAccent,
  },
  profileInfo: {
    gap: theme.spacing.xs,
    flex: 1,
  },
  profileName: {
    ...theme.typography.titleMd,
    color: theme.colors.inkPrimary,
  },
  profileEmail: {
    ...theme.typography.monoSm,
    color: theme.colors.inkSecondary,
  },
  groupCard: {
    backgroundColor: theme.colors.surfaceCard,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderBottomWidth: 2,
    borderRadius: theme.radius.default,
    overflow: 'hidden',
    ...theme.shadow.card,
  },
  settingsRow: {
    minHeight: 48,
    paddingHorizontal: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.hairline,
  },
  rowPressed: {
    backgroundColor: theme.colors.surfacePanel,
  },
  rowLabel: {
    ...theme.typography.bodyMd,
    color: theme.colors.inkPrimary,
  },
  buildRow: {
    minHeight: 44,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.surfacePanel,
    borderTopWidth: 1,
    borderTopColor: theme.colors.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  buildLabel: {
    ...theme.typography.labelSm,
    color: theme.colors.inkSecondary,
  },
  buildValue: {
    ...theme.typography.monoSm,
    color: theme.colors.inkPrimary,
  },
  footer: {
    paddingHorizontal: theme.spacing.pageMargin,
    paddingBottom: theme.spacing.lg,
    paddingTop: theme.spacing.xs,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(21,21,21,0.35)',
    justifyContent: 'center',
    padding: theme.spacing.pageMargin,
  },
  modalCard: {
    backgroundColor: theme.colors.surfaceCard,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    gap: theme.spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    ...theme.typography.headlineMd,
    color: theme.colors.inkPrimary,
  },
  modalBody: {
    ...theme.typography.bodyMd,
    color: theme.colors.inkSecondary,
  },
  drainText: {
    ...theme.typography.monoSm,
    color: theme.colors.forestGreen,
  },
});
