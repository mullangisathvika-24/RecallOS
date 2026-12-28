import { Check, Plus, X } from 'lucide-react-native';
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

import {
  Card,
  FormField,
  formatDateKey,
  IconButton,
  PrimaryButton,
} from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { theme } from '@/theme';

export default function HabitTrackerScreen() {
  const { habits, toggleHabit, addHabit } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');

  const completedCount = habits.filter((h) => h.completedToday).length;
  const totalCount = habits.length;
  const maxStreak = habits.reduce((max, h) => Math.max(max, h.streak), 0);
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const todayLabel = formatDateKey(new Date().toISOString());

  const handleAdd = () => {
    if (!newTitle.trim()) return;
    addHabit(newTitle);
    setNewTitle('');
    setModalOpen(false);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headline}>Habits</Text>
        <Text style={styles.monoMuted}>{todayLabel}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Card variant="filled" style={styles.progressCard}>
          <View style={styles.progressBadge}>
            <Text style={styles.progressBadgeText}>
              Daily completion: {completedCount}/{totalCount} · {maxStreak}d streak
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${pct}%` }]} />
          </View>
        </Card>

        <View style={styles.listCard}>
          {habits.map((habit, index) => (
            <Pressable
              key={habit.id}
              onPress={() => toggleHabit(habit.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: habit.completedToday }}
              style={({ pressed }) => [
                styles.habitRow,
                index > 0 && styles.habitRowBorder,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.habitLeft}>
                <View
                  style={[
                    styles.checkbox,
                    habit.completedToday ? styles.checkboxChecked : styles.checkboxUnchecked,
                  ]}
                >
                  {habit.completedToday ? (
                    <Check size={14} color={theme.colors.onForestGreen} strokeWidth={2.5} />
                  ) : null}
                </View>
                <Text style={styles.habitTitle}>{habit.title}</Text>
              </View>

              <View
                style={[
                  styles.streakPill,
                  habit.completedToday ? styles.streakPillActive : styles.streakPillMuted,
                ]}
              >
                <Text
                  style={[
                    styles.streakText,
                    habit.completedToday ? styles.streakTextActive : styles.streakTextMuted,
                  ]}
                >
                  {habit.streak}d
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <View style={styles.ctaFooter}>
        <PrimaryButton
          label="Add habit"
          onPress={() => setModalOpen(true)}
          icon={<Plus size={18} color={theme.colors.onForestGreen} strokeWidth={2} />}
        />
      </View>

      <Modal
        visible={modalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New habit</Text>
              <IconButton onPress={() => setModalOpen(false)} accessibilityLabel="Close">
                <X size={20} color={theme.colors.inkPrimary} strokeWidth={1.75} />
              </IconButton>
            </View>
            <FormField
              label="Habit title"
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="e.g. Review 10 flashcards"
              autoFocus
            />
            <PrimaryButton label="Save habit" onPress={handleAdd} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.canvas,
  },
  header: {
    paddingHorizontal: theme.spacing.pageMargin,
    paddingTop: theme.spacing.md,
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
  monoMuted: {
    ...theme.typography.monoSm,
    color: theme.colors.inkSecondary,
  },
  scrollContent: {
    padding: theme.spacing.pageMargin,
    gap: theme.spacing.md,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  progressCard: {
    gap: theme.spacing.sm,
  },
  progressBadge: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.amberTint,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.xs,
  },
  progressBadgeText: {
    ...theme.typography.monoSm,
    color: theme.colors.onAmberTint,
  },
  progressTrack: {
    width: '100%',
    height: 6,
    backgroundColor: theme.colors.surfaceCard,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.amberAccent,
    borderRadius: theme.radius.full,
  },
  listCard: {
    backgroundColor: theme.colors.surfaceCard,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderBottomWidth: 2,
    borderRadius: theme.radius.default,
    overflow: 'hidden',
    ...theme.shadow.card,
  },
  habitRow: {
    minHeight: 52,
    paddingHorizontal: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  habitRowBorder: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.hairline,
  },
  habitLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    flex: 1,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: theme.radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: theme.colors.forestGreen,
  },
  checkboxUnchecked: {
    backgroundColor: theme.colors.surfaceCard,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
  },
  habitTitle: {
    ...theme.typography.bodyMd,
    color: theme.colors.inkPrimary,
    flex: 1,
  },
  streakPill: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.xs,
  },
  streakPillActive: {
    backgroundColor: theme.colors.amberTint,
  },
  streakPillMuted: {
    backgroundColor: 'transparent',
  },
  streakText: {
    ...theme.typography.monoSm,
  },
  streakTextActive: {
    color: theme.colors.onAmberTint,
  },
  streakTextMuted: {
    color: theme.colors.inkSecondary,
  },
  ctaFooter: {
    paddingHorizontal: theme.spacing.pageMargin,
    paddingVertical: theme.spacing.sm,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(21,21,21,0.35)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: theme.colors.surfaceCard,
    borderTopWidth: 1,
    borderTopColor: theme.colors.hairline,
    borderTopLeftRadius: theme.radius.lg,
    borderTopRightRadius: theme.radius.lg,
    paddingHorizontal: theme.spacing.pageMargin,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.xl,
    gap: theme.spacing.md,
  },
  modalHandle: {
    width: 48,
    height: 6,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.hairline,
    alignSelf: 'center',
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
});
