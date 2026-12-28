import { useRouter } from 'expo-router';
import { ArrowLeft, Mic, Search, Square } from 'lucide-react-native';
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
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { theme } from '@/theme';

const MODES: { key: SearchMode; label: string }[] = [
  { key: 'hybrid', label: 'Hybrid' },
  { key: 'semantic', label: 'Semantic' },
  { key: 'lexical', label: 'Lexical' },
];

export default function SearchPackedContextScreen() {
  const router = useRouter();
  const voice = useVoiceRecorder();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<SearchMode>('hybrid');
  const [loading, setLoading] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<'search' | 'ask'>('search');
  const [results, setResults] = useState<MemorySearchResult[]>([]);
  const [packed, setPacked] = useState<PackedContext | null>(null);
  const [contextOpen, setContextOpen] = useState(true);
  const [searchedOnce, setSearchedOnce] = useState(false);

  const handleMicPress = async () => {
    setError(null);
    voice.clearError();
    if (voice.isRecording) {
      const transcript = await voice.stopAndTranscribe();
      if (transcript) {
        setQuery((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
      }
      return;
    }
    await voice.startRecording();
  };

  const runSearch = async (nextMode: SearchMode = mode, nextQuery: string = query) => {
    const trimmed = nextQuery.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    setAnswer(null);
    setLastAction('search');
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

  const runAsk = async () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setAsking(true);
    setError(null);
    setPacked(null);
    setLastAction('ask');
    setSearchedOnce(true);
    try {
      const res = await api.askMemories({
        query: trimmed,
        mode,
        limit: 8,
      });
      setAnswer(res.answer);
      setResults(res.sources);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'AI recall failed.');
    } finally {
      setAsking(false);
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
        <View style={styles.searchRow}>
          <View style={styles.searchBar}>
            <Search size={20} color={theme.colors.inkSecondary} strokeWidth={1.75} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => void runSearch()}
              placeholder="Search or ask memories..."
              placeholderTextColor={theme.colors.inkSecondary}
              returnKeyType="search"
              accessibilityLabel="Search memories"
              style={styles.searchInput}
            />
          </View>
          <Pressable
            onPress={() => void handleMicPress()}
            disabled={voice.phase === 'transcribing'}
            accessibilityRole="button"
            accessibilityLabel={voice.isRecording ? 'Stop voice search' : 'Voice search'}
            style={({ pressed }) => [
              styles.micButton,
              voice.isRecording && styles.micButtonRecording,
              pressed && styles.askButtonPressed,
            ]}
          >
            {voice.phase === 'transcribing' ? (
              <ActivityIndicator size="small" color={theme.colors.forestGreen} />
            ) : voice.isRecording ? (
              <Square size={16} color={theme.colors.onErrorContainer} fill={theme.colors.onErrorContainer} />
            ) : (
              <Mic size={18} color={theme.colors.inkPrimary} strokeWidth={1.75} />
            )}
          </Pressable>
          <Pressable
            onPress={() => void runAsk()}
            disabled={asking || !query.trim()}
            accessibilityRole="button"
            accessibilityLabel="Ask AI"
            style={({ pressed }) => [
              styles.askButton,
              pressed && styles.askButtonPressed,
              (asking || !query.trim()) && styles.askButtonDisabled,
            ]}
          >
            {asking ? (
              <ActivityIndicator size="small" color={theme.colors.onForestGreen} />
            ) : (
              <Text style={styles.askButtonText}>Ask AI</Text>
            )}
          </Pressable>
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

        {loading || asking || voice.phase === 'transcribing' ? (
          <View style={styles.statusRow}>
            <ActivityIndicator size="small" color={theme.colors.forestGreen} />
            <Text style={styles.monoMuted}>
              {voice.phase === 'transcribing'
                ? 'Transcribing voice query...'
                : asking
                  ? 'Synthesizing answer...'
                  : 'Querying index...'}
            </Text>
          </View>
        ) : null}

        {error || voice.error ? (
          <View accessibilityRole="alert" style={styles.errorBanner}>
            <Text style={styles.errorText}>{error ?? voice.error}</Text>
            {error && query.trim() ? (
              <View style={styles.errorActions}>
                <Pressable
                  onPress={() =>
                    lastAction === 'ask' ? void runAsk() : void runSearch(mode, query)
                  }
                  accessibilityRole="button"
                  style={styles.fallbackButton}
                >
                  <Text style={styles.fallbackButtonText}>Retry</Text>
                </Pressable>
                {mode !== 'lexical' ? (
                  <Pressable
                    onPress={() => {
                      setMode('lexical');
                      void runSearch('lexical', query);
                    }}
                    accessibilityRole="button"
                    style={styles.fallbackButton}
                  >
                    <Text style={styles.fallbackButtonText}>Try lexical</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}

        {answer ? (
          <Card style={styles.answerCard}>
            <View style={styles.answerHeader}>
              <Text style={styles.answerLabel}>Recall answer</Text>
              <Text style={styles.monoMuted}>
                {results.length} {results.length === 1 ? 'source' : 'sources'} · {mode}
              </Text>
            </View>
            <Text style={styles.answerText}>{answer}</Text>
            {results.length > 0 ? (
              <View style={styles.citationsRow}>
                {results.slice(0, 5).map((src, idx) => (
                  <Pressable
                    key={src.memory.id}
                    onPress={() =>
                      router.push({
                        pathname: '/memory/[id]',
                        params: { id: src.memory.id },
                      })
                    }
                    accessibilityRole="button"
                    style={styles.citationPill}
                  >
                    <Text style={styles.citationPillText}>
                      [{idx + 1}] {shortMemoryId(src.memory.id)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </Card>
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

        {searchedOnce && !loading && !asking && !error ? (
          <View style={styles.resultsSection}>
            <Text style={styles.monoMuted}>
              {answer ? `Sources (${results.length})` : `Ranked results (${results.length})`}
            </Text>
            {results.length === 0 ? (
              <Card style={styles.emptyCard}>
                <Text style={styles.emptyResultText}>
                  No memories matched &quot;{query.trim()}&quot;.
                </Text>
                {mode !== 'lexical' ? (
                  <Pressable
                    onPress={() => {
                      setMode('lexical');
                      void runSearch('lexical', query);
                    }}
                    accessibilityRole="button"
                    style={styles.fallbackButton}
                  >
                    <Text style={styles.fallbackButtonText}>Try lexical search</Text>
                  </Pressable>
                ) : null}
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
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  searchBar: {
    flex: 1,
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
  micButton: {
    width: theme.spacing.touchMin,
    height: theme.spacing.touchMin,
    borderRadius: theme.radius.default,
    backgroundColor: theme.colors.surfaceCard,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderBottomWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.card,
  },
  micButtonRecording: {
    backgroundColor: theme.colors.errorContainer,
    borderColor: theme.colors.errorBorder,
  },
  askButton: {
    minHeight: theme.spacing.touchMin,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.default,
    backgroundColor: theme.colors.forestGreen,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.onForestTint,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.buttonPrimary,
  },
  askButtonPressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.94,
  },
  askButtonDisabled: {
    opacity: 0.6,
  },
  askButtonText: {
    ...theme.typography.labelLg,
    color: theme.colors.onForestGreen,
  },
  answerCard: {
    gap: theme.spacing.xs,
  },
  answerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  answerLabel: {
    ...theme.typography.monoSm,
    color: theme.colors.forestGreen,
  },
  answerText: {
    ...theme.typography.bodyMd,
    color: theme.colors.inkPrimary,
  },
  citationsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
    paddingTop: theme.spacing.xs,
  },
  citationPill: {
    backgroundColor: theme.colors.surfacePanel,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  citationPillText: {
    ...theme.typography.monoSm,
    color: theme.colors.forestGreen,
  },
  errorActions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    paddingTop: theme.spacing.xs,
  },
  fallbackButton: {
    minHeight: 36,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  fallbackButtonText: {
    ...theme.typography.labelSm,
    color: theme.colors.forestGreen,
    textDecorationLine: 'underline',
  },
  emptyCard: {
    gap: theme.spacing.xs,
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
