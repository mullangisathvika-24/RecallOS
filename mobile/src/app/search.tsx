import { useRouter } from 'expo-router';
import { ArrowLeft, Search } from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  api,
  ApiError,
  MemorySearchResult,
  PackedContext,
  SearchMode,
} from '@/api';
import {
  Card,
  formatDateKey,
  IconButton,
  shortMemoryId,
} from '@/components/ui';
import { theme } from '@/theme';

const MODES: { key: SearchMode; label: string }[] = [
  { key: 'hybrid', label: 'Hybrid' },
  { key: 'semantic', label: 'Semantic' },
  { key: 'lexical', label: 'Lexical' },
];

export default function SearchPackedContextScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<SearchMode>('hybrid');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<MemorySearchResult[]>([]);
  const [packed, setPacked] = useState<PackedContext | null>(null);
  const [contextOpen, setContextOpen] = useState(true);
  const [searchedOnce, setSearchedOnce] = useState(false);

  const runSearch = async (nextMode: SearchMode = mode, nextQuery: string = query) => {
    const trimmed = nextQuery.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    setSearchedOnce(true);
    try {
      const res = await api.searchMemories({
        query: trimmed,
        mode: nextMode,
        pack_context: true,
        limit: 10,
      });
      setResults(res.results);
      setPacked(res.packed_context ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Search failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleModeChange = (nextMode: SearchMode) => {
    setMode(nextMode);
    if (query.trim()) {
      void runSearch(nextMode, query);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <IconButton onPress={() => router.back()} accessibilityLabel="Back to Feed">
          <ArrowLeft size={20} color={theme.colors.inkPrimary} strokeWidth={1.75} />
        </IconButton>
        <Text style={styles.headline}>Search</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.searchBar}>
          <Search size={20} color={theme.colors.inkSecondary} strokeWidth={1.75} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => void runSearch()}
            placeholder="Search memories..."
            placeholderTextColor={theme.colors.inkSecondary}
            returnKeyType="search"
            accessibilityLabel="Search memories"
            style={styles.searchInput}
          />
        </View>

        <View style={styles.modeTabs} accessibilityRole="tablist">
          {MODES.map((m) => {
            const active = mode === m.key;
            return (
              <Pressable
                key={m.key}
                onPress={() => handleModeChange(m.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[styles.modeTab, active && styles.modeTabActive]}
              >
                <Text
                  style={[styles.modeTabText, active && styles.modeTabTextActive]}
                >
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {loading ? (
          <View style={styles.statusRow}>
            <ActivityIndicator size="small" color={theme.colors.forestGreen} />
            <Text style={styles.monoMuted}>Querying index...</Text>
          </View>
        ) : null}

        {error ? (
          <View accessibilityRole="alert" style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {packed && packed.items.length > 0 ? (
          <View style={styles.contextPanel}>
            <Pressable
              onPress={() => setContextOpen((prev) => !prev)}
              accessibilityRole="button"
              style={styles.contextHeader}
            >
              <Text style={styles.contextTitle}>
                Synthesized context ({packed.items.length} memories)
              </Text>
              <View style={styles.tokenBadge}>
                <Text style={styles.tokenBadgeText}>
                  {packed.total_chars} chars
                </Text>
              </View>
            </Pressable>

            {contextOpen ? (
              <View style={styles.contextBody}>
                {packed.items.map((item, idx) => (
                  <Text key={item.citation.id} style={styles.citationLine} numberOfLines={2}>
                    [{idx + 1}] {shortMemoryId(item.citation.id)} [
                    {item.citation.score.toFixed(2)}] · {item.content.split('\n')[0]}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {searchedOnce && !loading ? (
          <View style={styles.resultsSection}>
            <Text style={styles.monoMuted}>Ranked results ({results.length})</Text>
            {results.length === 0 ? (
              <Card>
                <Text style={styles.emptyResultText}>
                  No memories matched &quot;{query.trim()}&quot;.
                </Text>
              </Card>
            ) : (
              results.map((res) => (
                <Pressable
                  key={res.memory.id}
                  onPress={() =>
                    router.push({
                      pathname: '/memory/[id]',
                      params: { id: res.memory.id },
                    })
                  }
                >
                  <Card style={styles.resultCard}>
                    <View style={styles.resultHeader}>
                      <Text style={styles.monoMuted}>
                        {shortMemoryId(res.memory.id)} · {formatDateKey(res.memory.created_at)}
                      </Text>
                      <View style={styles.scoreBadge}>
                        <Text style={styles.scoreBadgeText}>
                          [{res.score.toFixed(2)}]
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.resultTitle} numberOfLines={2}>
                      {res.memory.content.split('\n')[0]}
                    </Text>
                    <Text style={styles.resultSnippet} numberOfLines={3}>
                      {res.memory.content}
                    </Text>
                  </Card>
                </Pressable>
              ))
            )}
          </View>
        ) : null}
      </ScrollView>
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
  searchBar: {
    minHeight: theme.spacing.touchMin,
    backgroundColor: theme.colors.surfaceCard,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderBottomWidth: 2,
    borderRadius: theme.radius.default,
    paddingHorizontal: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    ...theme.shadow.card,
  },
  searchInput: {
    flex: 1,
    minHeight: theme.spacing.touchMin,
    ...theme.typography.bodyMd,
    color: theme.colors.inkPrimary,
  },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surfacePanel,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.default,
    padding: theme.spacing.xs,
    gap: theme.spacing.xs,
  },
  modeTab: {
    flex: 1,
    minHeight: theme.spacing.touchMin,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeTabActive: {
    backgroundColor: theme.colors.surfaceCard,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
  },
  modeTabText: {
    ...theme.typography.labelSm,
    color: theme.colors.inkSecondary,
  },
  modeTabTextActive: {
    color: theme.colors.inkPrimary,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  monoMuted: {
    ...theme.typography.monoSm,
    color: theme.colors.inkSecondary,
  },
  errorBanner: {
    backgroundColor: theme.colors.errorContainer,
    borderWidth: 1,
    borderColor: theme.colors.errorBorder,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.md,
  },
  errorText: {
    ...theme.typography.bodySm,
    color: theme.colors.onErrorContainer,
  },
  contextPanel: {
    backgroundColor: theme.colors.surfacePanel,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.forestGreen,
    borderRadius: theme.radius.default,
    overflow: 'hidden',
  },
  contextHeader: {
    minHeight: theme.spacing.touchMin,
    paddingHorizontal: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  contextTitle: {
    ...theme.typography.labelSm,
    color: theme.colors.inkPrimary,
    flex: 1,
  },
  tokenBadge: {
    backgroundColor: theme.colors.amberTint,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.xs,
  },
  tokenBadgeText: {
    ...theme.typography.monoSm,
    color: theme.colors.onAmberTint,
  },
  contextBody: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    paddingTop: theme.spacing.xs,
    borderTopWidth: 1,
    borderTopColor: theme.colors.hairline,
    gap: theme.spacing.xs,
  },
  citationLine: {
    ...theme.typography.monoSm,
    color: theme.colors.inkPrimary,
  },
  resultsSection: {
    gap: theme.spacing.sm,
  },
  emptyResultText: {
    ...theme.typography.bodySm,
    color: theme.colors.inkSecondary,
  },
  resultCard: {
    gap: theme.spacing.xs,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scoreBadge: {
    backgroundColor: theme.colors.tagNote,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.xs,
  },
  scoreBadgeText: {
    ...theme.typography.monoSm,
    color: theme.colors.onTagNote,
  },
  resultTitle: {
    ...theme.typography.titleMd,
    color: theme.colors.inkPrimary,
  },
  resultSnippet: {
    ...theme.typography.bodySm,
    color: theme.colors.inkSecondary,
  },
});
