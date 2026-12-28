import { useRouter } from 'expo-router';
import { Plus, Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MemoryItem } from '@/api';
import {
  Card,
  EmptyNotebookIllustration,
  formatDateKey,
  formatShortTimestamp,
  IconButton,
  PrimaryButton,
  shortMemoryId,
  SourceTag,
} from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { theme } from '@/theme';

type FilterKind = 'all' | 'note' | 'voice' | 'pending_embed' | 'starred' | 'link';

const FILTERS: { key: FilterKind; label: string; bg: string; fg: string }[] = [
  { key: 'all', label: 'All', bg: theme.colors.surfaceCard, fg: theme.colors.inkPrimary },
  { key: 'note', label: 'Text', bg: theme.colors.tagNote, fg: theme.colors.onTagNote },
  { key: 'voice', label: 'Voice', bg: theme.colors.tagVoice, fg: theme.colors.onTagVoice },
  { key: 'pending_embed', label: 'Pending embed', bg: theme.colors.amberTint, fg: theme.colors.onAmberTint },
  { key: 'starred', label: 'Starred', bg: theme.colors.amberTint, fg: theme.colors.onAmberTint },
  { key: 'link', label: 'Clips', bg: theme.colors.tagClip, fg: theme.colors.onTagClip },
];

function splitTitleAndBody(content: string): { title: string; body: string } {
  const lines = content.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return { title: 'Untitled memory', body: '' };
  if (lines.length === 1) {
    const text = lines[0];
    if (text.length <= 64) return { title: text, body: '' };
    const dot = text.indexOf('. ');
    if (dot > 12 && dot < 72) {
      return { title: text.slice(0, dot + 1), body: text.slice(dot + 2) };
    }
    return { title: `${text.slice(0, 56)}...`, body: text };
  }
  return { title: lines[0], body: lines.slice(1).join(' ') };
}

export default function MemoryFeedScreen() {
  const router = useRouter();
  const {
    user,
    memories,
    memoriesLoading,
    memoriesError,
    starredIds,
    refreshMemories,
  } = useApp();
  const [filter, setFilter] = useState<FilterKind>('all');

  const visibleFilters = useMemo(() => {
    const hasLegacyLinks = memories.some((m) => m.source === 'link');
    return hasLegacyLinks ? FILTERS : FILTERS.filter((f) => f.key !== 'link');
  }, [memories]);

  const filteredMemories = useMemo(() => {
    if (filter === 'all') return memories;
    if (filter === 'starred') return memories.filter((m) => starredIds.includes(m.id));
    if (filter === 'pending_embed') {
      return memories.filter((m) => {
        const status = m.metadata?.embedding_status;
        return status === 'pending' || status === 'deferred';
      });
    }
    return memories.filter((m) => m.source === filter);
  }, [memories, filter, starredIds]);

  const grouped = useMemo(() => {
    const map = new Map<string, MemoryItem[]>();
    for (const item of filteredMemories) {
      const dateKey = formatDateKey(item.created_at);
      const list = map.get(dateKey) ?? [];
      list.push(item);
      map.set(dateKey, list);
    }
    return Array.from(map.entries()).map(([date, items]) => ({ date, items }));
  }, [filteredMemories]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headline}>Feed</Text>
          <Text style={styles.countMono}>{filteredMemories.length}</Text>
        </View>
        <View style={styles.headerRight}>
          <IconButton
            onPress={() => router.push('/search')}
            accessibilityLabel="Search memories"
          >
            <Search size={18} color={theme.colors.inkPrimary} strokeWidth={1.75} />
          </IconButton>
          <Pressable
            onPress={() => router.push('/account')}
            accessibilityRole="button"
            accessibilityLabel="Open account"
            style={({ pressed }) => [styles.avatarButton, pressed && styles.pressed]}
          >
            <Text style={styles.avatarText}>{user?.initials ?? 'MK'}</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.chipBarWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipBar}
        >
          {visibleFilters.map((f) => {
            const active = filter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    backgroundColor: active ? theme.colors.forestGreen : f.bg,
                    borderColor: active ? theme.colors.forestGreen : theme.colors.hairline,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? theme.colors.onForestGreen : f.fg },
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {memoriesError ? (
        <View style={styles.errorStrip}>
          <Text style={styles.errorStripText} numberOfLines={2}>
            {memoriesError}
          </Text>
          <Pressable onPress={() => void refreshMemories()} style={styles.retryPill}>
            <Text style={styles.retryPillText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      {memoriesLoading && memories.length === 0 ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="small" color={theme.colors.forestGreen} />
          <Text style={styles.loadingText}>Loading memories...</Text>
        </View>
      ) : filteredMemories.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyCenter}>
            <View style={styles.emptyIllustrationBox}>
              <EmptyNotebookIllustration />
            </View>
            <View style={styles.emptyTextGroup}>
              <Text style={styles.emptyTitle}>Starting creating memories...</Text>
              <Text style={styles.emptySubtitle}>
                {filter === 'all'
                  ? 'Your personal index is empty.'
                  : 'No memories match the active filter.'}
              </Text>
            </View>
          </View>
          <View style={styles.ctaFooter}>
            <PrimaryButton
              label="Capture first memory"
              onPress={() => router.push('/capture')}
              icon={<Plus size={18} color={theme.colors.onForestGreen} strokeWidth={2} />}
            />
          </View>
        </View>
      ) : (
        <View style={styles.listWrapper}>
          <FlatList
            data={grouped}
            keyExtractor={(g) => g.date}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={memoriesLoading}
                onRefresh={() => void refreshMemories()}
                tintColor={theme.colors.forestGreen}
              />
            }
            renderItem={({ item: group }) => (
              <View style={styles.dateGroup}>
                <View style={styles.dateHeader}>
                  <Text style={styles.monoMuted}>{group.date}</Text>
                  <Text style={styles.monoMuted}>
                    {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
                  </Text>
                </View>

                {group.items.map((mem) => {
                  const { title, body } = splitTitleAndBody(mem.content);
                  return (
                    <Pressable
                      key={mem.id}
                      onPress={() =>
                        router.push({ pathname: '/memory/[id]', params: { id: mem.id } })
                      }
                      accessibilityRole="button"
                      style={({ pressed }) => [pressed && styles.pressed]}
                    >
                      <Card style={styles.memoryCard}>
                        <View style={styles.cardHeader}>
                          <Text style={styles.monoMuted}>
                            {formatShortTimestamp(mem.created_at)}
                          </Text>
                          <SourceTag source={mem.source} />
                        </View>
                        <View style={styles.cardBody}>
                          <Text style={styles.cardTitle} numberOfLines={2}>
                            {title}
                          </Text>
                          {body ? (
                            <Text style={styles.cardSnippet} numberOfLines={3}>
                              {body}
                            </Text>
                          ) : null}
                        </View>
                        <View style={styles.cardFooter}>
                          <View style={styles.tagsRow}>
                            {mem.tags.slice(0, 3).map((tag) => (
                              <Text key={tag} style={styles.monoMuted}>
                                #{tag}
                              </Text>
                            ))}
                          </View>
                          <Text style={styles.monoMuted}>{shortMemoryId(mem.id)}</Text>
                        </View>
                      </Card>
                    </Pressable>
                  );
                })}
              </View>
            )}
          />
          <View style={styles.ctaFooter}>
            <PrimaryButton
              label="Create memory"
              onPress={() => router.push('/capture')}
              icon={<Plus size={18} color={theme.colors.onForestGreen} strokeWidth={2} />}
            />
          </View>
        </View>
      )}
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: theme.spacing.sm,
  },
  headline: {
    ...theme.typography.headlineMd,
    color: theme.colors.inkPrimary,
  },
  countMono: {
    ...theme.typography.monoSm,
    color: theme.colors.inkSecondary,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  avatarButton: {
    minWidth: theme.spacing.touchMin,
    minHeight: theme.spacing.touchMin,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.amberAccent,
    borderWidth: 2,
    borderColor: theme.colors.amberTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...theme.typography.labelSm,
    color: theme.colors.onAmberAccent,
  },
  chipBarWrapper: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.hairline,
  },
  chipBar: {
    paddingHorizontal: theme.spacing.pageMargin,
    paddingVertical: theme.spacing.sm,
    gap: theme.spacing.sm,
    alignItems: 'center',
  },
  chip: {
    minHeight: theme.spacing.touchMin,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    ...theme.typography.labelSm,
  },
  errorStrip: {
    marginHorizontal: theme.spacing.pageMargin,
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.amberTint,
    borderWidth: 1,
    borderColor: theme.colors.amberAccent,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  errorStripText: {
    ...theme.typography.bodySm,
    color: theme.colors.onAmberTint,
    flex: 1,
  },
  retryPill: {
    minHeight: 44,
    paddingHorizontal: theme.spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  retryPillText: {
    ...theme.typography.labelSm,
    color: theme.colors.forestGreen,
    textDecorationLine: 'underline',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  loadingText: {
    ...theme.typography.monoSm,
    color: theme.colors.inkSecondary,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'space-between',
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  emptyCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.pageMargin,
    gap: theme.spacing.md,
  },
  emptyIllustrationBox: {
    width: 96,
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
  emptyTextGroup: {
    alignItems: 'center',
    gap: theme.spacing.xs,
    maxWidth: 290,
  },
  emptyTitle: {
    ...theme.typography.titleMd,
    color: theme.colors.inkPrimary,
    textAlign: 'center',
  },
  emptySubtitle: {
    ...theme.typography.bodySm,
    color: theme.colors.inkSecondary,
    textAlign: 'center',
  },
  listWrapper: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: theme.spacing.pageMargin,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    gap: theme.spacing.md,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  dateGroup: {
    gap: theme.spacing.sm,
  },
  dateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  monoMuted: {
    ...theme.typography.monoSm,
    color: theme.colors.inkSecondary,
  },
  memoryCard: {
    gap: theme.spacing.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardBody: {
    gap: theme.spacing.xs,
  },
  cardTitle: {
    ...theme.typography.titleMd,
    color: theme.colors.inkPrimary,
  },
  cardSnippet: {
    ...theme.typography.bodySm,
    color: theme.colors.inkSecondary,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: theme.spacing.xs,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  ctaFooter: {
    paddingHorizontal: theme.spacing.pageMargin,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.canvas,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
});
