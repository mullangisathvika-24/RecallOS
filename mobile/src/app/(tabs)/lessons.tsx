import { Check, Plus, X } from 'lucide-react-native';
import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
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

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const getTodayIndex = () => (new Date().getDay() + 6) % 7;

export default function LessonPlannerScreen() {
  const { lessons, toggleLessonDay, addLessonActivity } = useApp();
  const { width } = useWindowDimensions();
  const isNarrow = width < 360;
  const [modalOpen, setModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');

  const todayIndex = getTodayIndex();
  const todayLabel = formatDateKey(new Date().toISOString());
  const completedToday = lessons.filter((l) => l.days[todayIndex]).length;
  const totalSlots = lessons.length * 7;
  const checkedSlots = lessons.reduce(
    (sum, l) => sum + l.days.filter(Boolean).length,
    0
  );
  const consistency = totalSlots > 0 ? Math.round((checkedSlots / totalSlots) * 100) : 0;

  const handleAdd = () => {
    if (!newTitle.trim()) return;
    addLessonActivity(newTitle);
    setNewTitle('');
    setModalOpen(false);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headline}>Lesson Planner</Text>
        <Text style={styles.monoMuted}>{todayLabel}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.controlsRow}>
          <View style={styles.periodPill}>
            <Text style={styles.periodLabel}>This week</Text>
          </View>
          <Text style={styles.monoMuted}>7-day check-in</Text>
        </View>

        <Card variant="filled" style={styles.summaryCard}>
          <Text style={styles.summaryText}>
            Completed today: {completedToday}/{lessons.length}
          </Text>
          <Text style={styles.consistencyText}>Consistency: {consistency}%</Text>
        </Card>

        <View style={styles.matrixCard}>
          {isNarrow ? (
            <View style={[styles.matrixHeader, styles.matrixHeaderNarrow]}>
              <View style={styles.narrowRowTop}>
                <Text style={styles.headerLabel}>Activity</Text>
                <Text style={[styles.matrixColStreak, styles.headerLabelRight]}>Streak</Text>
              </View>
              <View style={[styles.matrixDays, styles.matrixDaysNarrow]}>
                {DAY_LABELS.map((d, idx) => (
                  <View
                    key={`${d}-${idx}`}
                    style={[
                      styles.dayHeaderCell,
                      styles.dayHeaderCellNarrow,
                      idx === todayIndex && styles.dayHeaderCellToday,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayHeaderText,
                        idx === todayIndex && styles.dayHeaderTextToday,
                      ]}
                    >
                      {d}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <View style={styles.matrixHeader}>
              <Text style={[styles.matrixColActivity, styles.headerLabel]}>Activity</Text>
              <View style={styles.matrixDays}>
                {DAY_LABELS.map((d, idx) => (
                  <View
                    key={`${d}-${idx}`}
                    style={[
                      styles.dayHeaderCell,
                      idx === todayIndex && styles.dayHeaderCellToday,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayHeaderText,
                        idx === todayIndex && styles.dayHeaderTextToday,
                      ]}
                    >
                      {d}
                    </Text>
                  </View>
                ))}
              </View>
              <Text style={[styles.matrixColStreak, styles.headerLabelRight]}>Streak</Text>
            </View>
          )}

          {lessons.map((act, rowIdx) => {
            const weekDone = act.days.filter(Boolean).length;
            const dayCells = act.days.map((checked, dayIdx) => {
              const isToday = dayIdx === todayIndex;
              return (
                <Pressable
                  key={dayIdx}
                  onPress={() => toggleLessonDay(act.id, dayIdx)}
                  disabled={!isToday}
                  hitSlop={isToday ? { top: 6, bottom: 6, left: 11, right: 11 } : undefined}
                  accessibilityRole="checkbox"
                  accessibilityLabel={`${act.title} day ${dayIdx + 1}`}
                  accessibilityState={{ checked, disabled: !isToday }}
                  style={[
                    styles.dayCellHit,
                    isNarrow && styles.dayCellHitNarrow,
                    isToday && styles.dayCellTodayWrap,
                    !isToday && styles.dayCellLocked,
                  ]}
                >
                  <View
                    style={[
                      styles.dayBox,
                      checked ? styles.dayBoxChecked : styles.dayBoxUnchecked,
                    ]}
                  >
                    {checked ? (
                      <Check size={13} color={theme.colors.onForestGreen} strokeWidth={2.5} />
                    ) : null}
                  </View>
                </Pressable>
              );
            });

            if (isNarrow) {
              return (
                <View
                  key={act.id}
                  style={[
                    styles.matrixRow,
                    styles.matrixRowNarrow,
                    rowIdx > 0 && styles.matrixRowBorder,
                  ]}
                >
                  <View style={styles.narrowRowTop}>
                    <Text style={styles.activityName} numberOfLines={2}>
                      {act.title}
                    </Text>
                    <Text
                      style={[
                        styles.streakValue,
                        weekDone >= 4 ? styles.streakValueHighlight : styles.streakValueMuted,
                      ]}
                    >
                      {weekDone}/7 {act.streak}d
                    </Text>
                  </View>
                  <View style={[styles.matrixDays, styles.matrixDaysNarrow]}>{dayCells}</View>
                </View>
              );
            }

            return (
              <View
                key={act.id}
                style={[styles.matrixRow, rowIdx > 0 && styles.matrixRowBorder]}
              >
                <Text style={styles.activityName} numberOfLines={2}>
                  {act.title}
                </Text>
                <View style={styles.matrixDays}>{dayCells}</View>
                <Text
                  style={[
                    styles.streakValue,
                    weekDone >= 4 ? styles.streakValueHighlight : styles.streakValueMuted,
                  ]}
                >
                  {weekDone}/7 {act.streak}d
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.ctaFooter}>
        <PrimaryButton
          label="Add activity"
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
              <Text style={styles.modalTitle}>New study activity</Text>
              <IconButton onPress={() => setModalOpen(false)} accessibilityLabel="Close">
                <X size={20} color={theme.colors.inkPrimary} strokeWidth={1.75} />
              </IconButton>
            </View>
            <FormField
              label="Activity title"
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="e.g. Distributed Systems"
              autoFocus
            />
            <PrimaryButton label="Save activity" onPress={handleAdd} />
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
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  periodPill: {
    backgroundColor: theme.colors.surfacePanel,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  periodLabel: {
    ...theme.typography.monoSm,
    color: theme.colors.inkPrimary,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.sm,
  },
  summaryText: {
    ...theme.typography.monoSm,
    color: theme.colors.inkPrimary,
  },
  consistencyText: {
    ...theme.typography.monoSm,
    color: theme.colors.forestGreen,
  },
  matrixCard: {
    backgroundColor: theme.colors.surfaceCard,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderBottomWidth: 2,
    borderRadius: theme.radius.default,
    overflow: 'hidden',
    ...theme.shadow.card,
  },
  matrixHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.surfacePanel,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.hairline,
    gap: theme.spacing.xs,
  },
  matrixHeaderNarrow: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: theme.spacing.xs,
  },
  matrixColActivity: {
    flex: 1,
  },
  headerLabel: {
    ...theme.typography.labelSm,
    color: theme.colors.inkSecondary,
  },
  headerLabelRight: {
    ...theme.typography.monoSm,
    color: theme.colors.inkSecondary,
    textAlign: 'right',
  },
  matrixDays: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  matrixDaysNarrow: {
    width: '100%',
    justifyContent: 'space-between',
  },
  dayHeaderCell: {
    width: 22,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  dayHeaderCellNarrow: {
    flex: 1,
    width: undefined,
  },
  dayHeaderCellToday: {
    backgroundColor: theme.colors.surfaceCard,
    borderRadius: theme.radius.xs,
  },
  dayHeaderText: {
    ...theme.typography.monoSm,
    color: theme.colors.inkSecondary,
  },
  dayHeaderTextToday: {
    color: theme.colors.inkPrimary,
  },
  matrixColStreak: {
    width: 52,
  },
  matrixRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.sm,
    minHeight: 52,
    gap: theme.spacing.xs,
  },
  matrixRowNarrow: {
    flexDirection: 'column',
    alignItems: 'stretch',
    paddingVertical: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  narrowRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  matrixRowBorder: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.hairline,
  },
  activityName: {
    flex: 1,
    ...theme.typography.bodySm,
    color: theme.colors.inkPrimary,
  },
  dayCellHit: {
    width: 22,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellHitNarrow: {
    flex: 1,
    width: undefined,
    height: 44,
  },
  dayCellTodayWrap: {
    backgroundColor: theme.colors.surfacePanel,
    borderRadius: theme.radius.xs,
  },
  dayCellLocked: {
    opacity: 0.45,
  },
  dayBox: {
    width: 19,
    height: 19,
    borderRadius: theme.radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBoxChecked: {
    backgroundColor: theme.colors.forestGreen,
  },
  dayBoxUnchecked: {
    backgroundColor: theme.colors.surfaceCard,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
  },
  streakValue: {
    width: 52,
    ...theme.typography.monoSm,
    textAlign: 'right',
  },
  streakValueHighlight: {
    color: theme.colors.onAmberTint,
  },
  streakValueMuted: {
    color: theme.colors.inkSecondary,
  },
  ctaFooter: {
    paddingHorizontal: theme.spacing.pageMargin,
    paddingVertical: theme.spacing.sm,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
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
