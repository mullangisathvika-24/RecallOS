import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, ChevronDown, ChevronRight, Star } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api, ApiError, MemoryItem, MemoryRelation } from '@/api';
import {
  Card,
  DestructiveButton,
  formatShortTimestamp,
  IconButton,
  PrimaryButton,
  SecondaryButton,
  shortMemoryId,
  SourceTag,
} from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { theme } from '@/theme';

export default function MemoryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { memories, starredIds, toggleStar, editMemory, removeMemory } = useApp();

  const [memory, setMemory] = useState<MemoryItem | null>(() =>
    memories.find((m) => m.id === id) ?? null
  );
  const hasMemoryRef = useRef(Boolean(memory));
  useEffect(() => {
    hasMemoryRef.current = Boolean(memory);
  }, [memory]);
  const [related, setRelated] = useState<MemoryRelation[]>([]);
  const [loading, setLoading] = useState(!memory);
  const [error, setError] = useState<string | null>(null);
  const [linkedExpanded, setLinkedExpanded] = useState(true);

  const [editing, setEditing] = useState(false);
  const [draftContent, setDraftContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isStarred = id ? starredIds.includes(id) : false;

  useEffect(() => {
    if (!id) return;
    let active = true;
    (async () => {
      try {
        const [fetched, rels] = await Promise.all([
          api.getMemory(id),
          api.getRelatedMemories(id).catch(() => [] as MemoryRelation[]),
        ]);
        if (!active) return;
        setMemory(fetched);
        setDraftContent(fetched.content);
        setRelated(rels);
        setError(null);
      } catch (err) {
        if (!active) return;
        if (!hasMemoryRef.current) {
          setError(err instanceof ApiError ? err.message : 'Memory not found.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  const handleSaveEdit = async () => {
    if (!memory || !draftContent.trim()) return;
    setSaving(true);
    try {
      const updated = await editMemory(memory.id, { content: draftContent.trim() });
      setMemory(updated);
      setEditing(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update memory.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!memory) return;
    Alert.alert('Delete memory', 'Remove this memory from your RecallOS index?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setDeleting(true);
          try {
            await removeMemory(memory.id);
            router.back();
          } catch (err) {
            setDeleting(false);
            setError(err instanceof ApiError ? err.message : 'Failed to delete memory.');
          }
        },
      },
    ]);
  };

  const titleLine = memory
    ? memory.content.split('\n')[0].slice(0, 72)
    : 'Memory detail';

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <IconButton onPress={() => router.back()} accessibilityLabel="Back to Feed">
          <ArrowLeft size={20} color={theme.colors.inkPrimary} strokeWidth={1.75} />
        </IconButton>

        <Text style={styles.headerMono}>
          {memory ? `${shortMemoryId(memory.id)} · ${formatShortTimestamp(memory.created_at).slice(0, 10)}` : 'MEMORY'}
        </Text>

        <IconButton
          onPress={() => id && toggleStar(id)}
          accessibilityLabel={isStarred ? 'Unstar memory' : 'Star memory'}
        >
          <Star
            size={18}
            color={isStarred ? theme.colors.amberAccent : theme.colors.inkSecondary}
            fill={isStarred ? theme.colors.amberAccent : 'none'}
            strokeWidth={1.75}
          />
        </IconButton>
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="small" color={theme.colors.forestGreen} />
          <Text style={styles.monoMuted}>Loading memory...</Text>
        </View>
      ) : error && !memory ? (
        <View style={styles.centerState}>
          <Text style={styles.errorTitle}>Memory not found</Text>
          <Text style={styles.errorBody}>{error}</Text>
          <SecondaryButton label="Return to Feed" onPress={() => router.back()} />
        </View>
      ) : memory ? (
        <>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {editing ? (
              <View style={styles.editBox}>
                <Text style={styles.fieldLabel}>Edit memory</Text>
                <TextInput
                  value={draftContent}
                  onChangeText={setDraftContent}
                  multiline
                  textAlignVertical="top"
                  style={styles.editInput}
                />
                <View style={styles.editActions}>
                  <SecondaryButton
                    label="Cancel"
                    onPress={() => {
                      setDraftContent(memory.content);
                      setEditing(false);
                    }}
                    style={styles.flexOne}
                  />
                  <View style={styles.flexOne}>
                    <PrimaryButton label="Save changes" onPress={handleSaveEdit} loading={saving} />
                  </View>
                </View>
              </View>
            ) : (
              <>
                <Text style={styles.title}>{titleLine}</Text>
                <Text style={styles.body}>{memory.content}</Text>
              </>
            )}

            <Card variant="filled" style={styles.metaCard}>
              <View style={styles.metaRow}>
                <Text style={styles.monoMuted}>Source</Text>
                <SourceTag source={memory.source} />
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.monoMuted}>Tags</Text>
                <Text style={styles.metaValue}>
                  {memory.tags.length > 0
                    ? memory.tags.map((t) => `#${t}`).join(', ')
                    : 'none'}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.monoMuted}>Last synced</Text>
                <Text style={styles.metaSynced}>
                  {formatShortTimestamp(memory.updated_at)}
                </Text>
              </View>
            </Card>

            <View style={styles.linkedCard}>
              <Pressable
                onPress={() => setLinkedExpanded((prev) => !prev)}
                accessibilityRole="button"
                style={styles.linkedHeader}
              >
                <Text style={styles.linkedTitle}>Linked memories</Text>
                <View style={styles.linkedCountRow}>
                  <Text style={styles.monoMuted}>{related.length}</Text>
                  <ChevronDown
                    size={18}
                    color={theme.colors.inkSecondary}
                    style={{
                      transform: [{ rotate: linkedExpanded ? '0deg' : '-90deg' }],
                    }}
                  />
                </View>
              </Pressable>

              {linkedExpanded ? (
                <View style={styles.linkedBody}>
                  {related.length === 0 ? (
                    <Text style={styles.monoMuted}>No linked memories yet.</Text>
                  ) : (
                    related.map((rel, idx) => {
                      const cachedRel = memories.find((m) => m.id === rel.related_memory_id);
                      const borderColor =
                        idx % 2 === 0
                          ? theme.colors.forestGreen
                          : theme.colors.amberAccent;
                      return (
                        <Pressable
                          key={rel.related_memory_id}
                          onPress={() =>
                            router.push({
                              pathname: '/memory/[id]',
                              params: { id: rel.related_memory_id },
                            })
                          }
                          style={[
                            styles.linkedRow,
                            idx > 0 && styles.linkedRowTop,
                            { borderLeftColor: borderColor },
                          ]}
                        >
                          <View style={styles.linkedRowText}>
                            <Text style={styles.linkedItemTitle} numberOfLines={1}>
                              {cachedRel?.content.split('\n')[0] ??
                                shortMemoryId(rel.related_memory_id)}
                            </Text>
                            <Text style={styles.monoMuted}>
                              {shortMemoryId(rel.related_memory_id)} · score{' '}
                              {rel.score.toFixed(2)}
                            </Text>
                          </View>
                          <ChevronRight size={18} color={theme.colors.inkSecondary} />
                        </Pressable>
                      );
                    })
                  )}
                </View>
              ) : null}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <SecondaryButton
              label="Edit"
              onPress={() => {
                setDraftContent(memory.content);
                setEditing(true);
              }}
              style={styles.flexOne}
            />
            <DestructiveButton
              label="Delete memory"
              onPress={handleDelete}
              loading={deleting}
              style={styles.flexOne}
            />
          </View>
        </>
      ) : null}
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
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerMono: {
    ...theme.typography.monoSm,
    color: theme.colors.inkSecondary,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  errorTitle: {
    ...theme.typography.headlineMd,
    color: theme.colors.inkPrimary,
  },
  errorBody: {
    ...theme.typography.bodySm,
    color: theme.colors.inkSecondary,
    textAlign: 'center',
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.pageMargin,
    paddingVertical: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  title: {
    ...theme.typography.headlineMd,
    color: theme.colors.inkPrimary,
  },
  body: {
    ...theme.typography.bodyMd,
    color: theme.colors.inkPrimary,
  },
  editBox: {
    gap: theme.spacing.sm,
  },
  fieldLabel: {
    ...theme.typography.labelSm,
    color: theme.colors.inkPrimary,
  },
  editInput: {
    minHeight: 140,
    backgroundColor: theme.colors.surfaceCard,
    borderWidth: 1,
    borderColor: theme.colors.forestGreen,
    borderRadius: theme.radius.default,
    padding: theme.spacing.md,
    ...theme.typography.bodyMd,
    color: theme.colors.inkPrimary,
  },
  editActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  metaCard: {
    gap: theme.spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 28,
  },
  monoMuted: {
    ...theme.typography.monoSm,
    color: theme.colors.inkSecondary,
  },
  metaValue: {
    ...theme.typography.monoSm,
    color: theme.colors.inkPrimary,
  },
  metaSynced: {
    ...theme.typography.monoSm,
    color: theme.colors.forestGreen,
  },
  linkedCard: {
    backgroundColor: theme.colors.surfaceCard,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderBottomWidth: 2,
    borderRadius: theme.radius.default,
    overflow: 'hidden',
    ...theme.shadow.card,
  },
  linkedHeader: {
    minHeight: theme.spacing.touchMin,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.surfacePanel,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  linkedTitle: {
    ...theme.typography.labelSm,
    color: theme.colors.inkPrimary,
  },
  linkedCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  linkedBody: {
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  linkedRow: {
    minHeight: theme.spacing.touchMin,
    paddingLeft: theme.spacing.sm,
    borderLeftWidth: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  linkedRowTop: {
    paddingTop: theme.spacing.xs,
  },
  linkedRowText: {
    flex: 1,
    gap: 2,
  },
  linkedItemTitle: {
    ...theme.typography.titleMd,
    color: theme.colors.inkPrimary,
  },
  footer: {
    paddingHorizontal: theme.spacing.pageMargin,
    paddingVertical: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.hairline,
    backgroundColor: theme.colors.surfaceCard,
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  flexOne: {
    flex: 1,
  },
});
