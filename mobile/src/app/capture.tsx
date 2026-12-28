import { useRouter } from 'expo-router';
import { Mic, RotateCcw, Square, Trash2, X } from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError, MemorySource } from '@/api';
import { IconButton, PrimaryButton } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { formatVoiceDuration, useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { theme } from '@/theme';

type UiSource = 'note' | 'voice';

const SOURCE_OPTIONS: {
  key: UiSource;
  label: string;
  apiSource: MemorySource;
  bg: string;
  fg: string;
}[] = [
  { key: 'note', label: 'note (text)', apiSource: 'note', bg: theme.colors.tagNote, fg: theme.colors.onTagNote },
  { key: 'voice', label: 'voice (audio)', apiSource: 'voice', bg: theme.colors.tagVoice, fg: theme.colors.onTagVoice },
];

const SUGGESTED_TAGS = ['sqlite', 'systems', 'local-first'];

export default function QuickCaptureScreen() {
  const router = useRouter();
  const { addMemory, pendingCaptures, queuePendingCapture, retryPendingCaptures } = useApp();
  const voice = useVoiceRecorder();

  const [content, setContent] = useState('');
  const [source, setSource] = useState<UiSource>('note');
  const [selectedTags, setSelectedTags] = useState<string[]>(['systems']);
  const [addingTag, setAddingTag] = useState(false);
  const [customTag, setCustomTag] = useState('');
  const [retryingQueue, setRetryingQueue] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleToggleRecording = async () => {
    setError(null);
    voice.clearError();
    if (voice.isRecording) {
      const transcript = await voice.stopAndTranscribe();
      if (transcript) {
        setContent((prev) => (prev.trim() ? `${prev.trim()}\n${transcript}` : transcript));
      }
      return;
    }
    await voice.startRecording();
  };

  const handleDiscardVoice = () => {
    voice.discardRecording();
    setContent('');
    setError(null);
  };

  const handleRetryQueue = async () => {
    setRetryingQueue(true);
    await retryPendingCaptures();
    setRetryingQueue(false);
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleCommitTag = () => {
    const clean = customTag.trim().replace(/^#/, '').toLowerCase();
    if (clean && !selectedTags.includes(clean)) {
      setSelectedTags((prev) => [...prev, clean]);
    }
    setCustomTag('');
    setAddingTag(false);
  };

  const handleSave = async () => {
    const trimmed = content.trim();
    if (!trimmed) {
      setError('Please write or paste a memory before saving.');
      return;
    }
    setError(null);
    setSaving(true);
    const payload = {
      content: trimmed,
      source: SOURCE_OPTIONS.find((s) => s.key === source)?.apiSource ?? 'note',
      tags: selectedTags,
    };
    try {
      await addMemory(payload);
      voice.discardRecording();
      router.back();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to save memory.';
      if (err instanceof ApiError && (err.status === 0 || err.status >= 500)) {
        queuePendingCapture(payload, msg);
        setError(`${msg} Saved to local retry queue.`);
      } else {
        setError(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <Text style={styles.headline}>Quick capture</Text>
            <IconButton onPress={() => router.back()} accessibilityLabel="Close sheet">
              <X size={20} color={theme.colors.inkPrimary} strokeWidth={1.75} />
            </IconButton>
          </View>

          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            {pendingCaptures.length > 0 ? (
              <View style={styles.retryQueueBanner}>
                <View style={styles.retryBadge}>
                  <Text style={styles.retryBadgeText}>
                    {pendingCaptures.length} pending
                  </Text>
                </View>
                <Text style={styles.retryQueueText} numberOfLines={1}>
                  Queued locally for retry
                </Text>
                <Pressable
                  onPress={() => void handleRetryQueue()}
                  disabled={retryingQueue}
                  accessibilityRole="button"
                  style={styles.retryQueueButton}
                >
                  <Text style={styles.retryQueueButtonText}>
                    {retryingQueue ? 'Retrying...' : 'Retry'}
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {source === 'voice' ? (
              <View style={styles.voicePanel}>
                <View style={styles.voiceTopRow}>
                  <View style={styles.voiceStatusGroup}>
                    <Text style={styles.fieldLabel}>Voice recorder</Text>
                    <Text style={styles.voiceStatusText}>
                      {voice.phase === 'transcribing'
                        ? 'Transcribing audio...'
                        : voice.isRecording
                          ? `Recording ${formatVoiceDuration(voice.durationMillis)}`
                          : voice.phase === 'recorded'
                            ? 'Transcript ready. Edit below or re-record.'
                            : 'Tap record, then edit the transcript below.'}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => void handleToggleRecording()}
                    disabled={voice.phase === 'transcribing'}
                    accessibilityRole="button"
                    accessibilityLabel={
                      voice.isRecording ? 'Stop recording' : 'Record voice note'
                    }
                    style={({ pressed }) => [
                      styles.recordButton,
                      voice.isRecording && styles.recordButtonActive,
                      pressed && styles.pressed,
                      voice.phase === 'transcribing' && styles.disabledButton,
                    ]}
                  >
                    {voice.phase === 'transcribing' ? (
                      <ActivityIndicator size="small" color={theme.colors.onForestGreen} />
                    ) : voice.isRecording ? (
                      <>
                        <Square size={15} color={theme.colors.onErrorContainer} fill={theme.colors.onErrorContainer} />
                        <Text style={styles.recordButtonTextActive}>Stop</Text>
                      </>
                    ) : voice.phase === 'recorded' ? (
                      <>
                        <RotateCcw size={15} color={theme.colors.onForestGreen} strokeWidth={2} />
                        <Text style={styles.recordButtonText}>Re-record</Text>
                      </>
                    ) : (
                      <>
                        <Mic size={16} color={theme.colors.onForestGreen} strokeWidth={2} />
                        <Text style={styles.recordButtonText}>Record</Text>
                      </>
                    )}
                  </Pressable>
                </View>

                {voice.phase === 'recorded' && !voice.isRecording ? (
                  <View style={styles.voiceActionsRow}>
                    <Pressable
                      onPress={handleDiscardVoice}
                      accessibilityRole="button"
                      style={styles.discardButton}
                    >
                      <Trash2 size={14} color={theme.colors.inkSecondary} strokeWidth={1.75} />
                      <Text style={styles.discardButtonText}>Discard</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Memory note</Text>
              <TextInput
                value={content}
                onChangeText={setContent}
                placeholder={
                  source === 'voice'
                    ? 'Record audio above or type your voice note...'
                    : 'Write or paste a memory...'
                }
                placeholderTextColor={theme.colors.inkSecondary}
                multiline
                numberOfLines={5}
                textAlignVertical="top"
                style={styles.textarea}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Source</Text>
              <View style={styles.sourceGrid} accessibilityRole="radiogroup">
                {SOURCE_OPTIONS.map((opt) => {
                  const active = source === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => setSource(opt.key)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: active }}
                      style={[
                        styles.sourceOption,
                        { backgroundColor: opt.bg },
                        active && styles.sourceOptionActive,
                      ]}
                    >
                      <Text style={[styles.sourceOptionText, { color: opt.fg }]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Tags</Text>
              <View style={styles.tagsWrap}>
                {Array.from(new Set([...SUGGESTED_TAGS, ...selectedTags])).map((tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <Pressable
                      key={tag}
                      onPress={() => toggleTag(tag)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[
                        styles.tagChip,
                        active ? styles.tagChipActive : styles.tagChipInactive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.tagChipText,
                          active ? styles.tagChipTextActive : styles.tagChipTextInactive,
                        ]}
                      >
                        #{tag}
                      </Text>
                    </Pressable>
                  );
                })}

                {addingTag ? (
                  <TextInput
                    value={customTag}
                    onChangeText={setCustomTag}
                    onSubmitEditing={handleCommitTag}
                    onBlur={handleCommitTag}
                    placeholder="tag-name"
                    placeholderTextColor={theme.colors.inkSecondary}
                    autoFocus
                    autoCapitalize="none"
                    style={styles.tagInput}
                  />
                ) : (
                  <Pressable
                    onPress={() => setAddingTag(true)}
                    accessibilityRole="button"
                    style={[styles.tagChip, styles.tagChipInactive]}
                  >
                    <Text style={styles.addTagText}>+ Add tag</Text>
                  </Pressable>
                )}
              </View>
            </View>

            {error || voice.error ? (
              <View accessibilityRole="alert" style={styles.errorBanner}>
                <Text style={styles.errorText}>{error ?? voice.error}</Text>
              </View>
            ) : null}
          </ScrollView>

          <View style={styles.footer}>
            <PrimaryButton label="Save memory" onPress={handleSave} loading={saving} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.surfacePanel,
  },
  flex: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    flex: 1,
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.surfaceCard,
    borderTopWidth: 1,
    borderTopColor: theme.colors.hairline,
    borderTopLeftRadius: theme.radius.lg,
    borderTopRightRadius: theme.radius.lg,
    paddingHorizontal: theme.spacing.pageMargin,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  handle: {
    width: 48,
    height: 6,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.hairline,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headline: {
    ...theme.typography.headlineMd,
    color: theme.colors.inkPrimary,
  },
  body: {
    gap: theme.spacing.md,
    paddingBottom: theme.spacing.md,
  },
  fieldGroup: {
    gap: theme.spacing.xs,
  },
  fieldLabel: {
    ...theme.typography.labelSm,
    color: theme.colors.inkPrimary,
  },
  voicePanel: {
    backgroundColor: theme.colors.surfacePanel,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.default,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  voiceTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  voiceActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: theme.colors.hairline,
    paddingTop: theme.spacing.xs,
  },
  discardButton: {
    minHeight: 36,
    paddingHorizontal: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  discardButtonText: {
    ...theme.typography.labelSm,
    color: theme.colors.inkSecondary,
  },
  retryQueueBanner: {
    backgroundColor: theme.colors.amberTint,
    borderWidth: 1,
    borderColor: theme.colors.amberAccent,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  retryBadge: {
    backgroundColor: theme.colors.surfaceCard,
    borderRadius: theme.radius.xs,
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: 2,
  },
  retryBadgeText: {
    ...theme.typography.monoSm,
    color: theme.colors.onAmberTint,
  },
  retryQueueText: {
    ...theme.typography.bodySm,
    color: theme.colors.onAmberTint,
    flex: 1,
  },
  retryQueueButton: {
    minHeight: 36,
    paddingHorizontal: theme.spacing.sm,
    justifyContent: 'center',
  },
  retryQueueButtonText: {
    ...theme.typography.labelSm,
    color: theme.colors.forestGreen,
    textDecorationLine: 'underline',
  },
  voiceStatusGroup: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  voiceStatusText: {
    ...theme.typography.monoSm,
    color: theme.colors.inkSecondary,
  },
  recordButton: {
    minHeight: theme.spacing.touchMin,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.default,
    backgroundColor: theme.colors.forestGreen,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.onForestTint,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
  },
  recordButtonActive: {
    backgroundColor: theme.colors.errorContainer,
    borderWidth: 1,
    borderColor: theme.colors.errorBorder,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.errorBorder,
  },
  recordButtonText: {
    ...theme.typography.labelLg,
    color: theme.colors.onForestGreen,
  },
  recordButtonTextActive: {
    ...theme.typography.labelLg,
    color: theme.colors.onErrorContainer,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.94,
  },
  disabledButton: {
    opacity: 0.6,
  },
  textarea: {
    minHeight: 128,
    backgroundColor: theme.colors.canvas,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.default,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    ...theme.typography.bodyMd,
    color: theme.colors.inkPrimary,
  },
  sourceGrid: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surfacePanel,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.default,
    padding: theme.spacing.xs,
    gap: theme.spacing.xs,
  },
  sourceOption: {
    flex: 1,
    minHeight: theme.spacing.touchMin,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceOptionActive: {
    borderColor: theme.colors.forestGreen,
  },
  sourceOptionText: {
    ...theme.typography.monoSm,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    alignItems: 'center',
  },
  tagChip: {
    minHeight: theme.spacing.touchMin,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagChipActive: {
    backgroundColor: theme.colors.forestGreen,
    borderColor: theme.colors.forestGreen,
  },
  tagChipInactive: {
    backgroundColor: theme.colors.surfaceCard,
    borderColor: theme.colors.hairline,
  },
  tagChipText: {
    ...theme.typography.monoSm,
  },
  tagChipTextActive: {
    color: theme.colors.onForestGreen,
  },
  tagChipTextInactive: {
    color: theme.colors.inkSecondary,
  },
  addTagText: {
    ...theme.typography.labelSm,
    color: theme.colors.inkSecondary,
  },
  tagInput: {
    minHeight: theme.spacing.touchMin,
    minWidth: 100,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.forestGreen,
    backgroundColor: theme.colors.canvas,
    ...theme.typography.monoSm,
    color: theme.colors.inkPrimary,
  },
  errorBanner: {
    backgroundColor: theme.colors.errorContainer,
    borderWidth: 1,
    borderColor: theme.colors.errorBorder,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  errorText: {
    ...theme.typography.bodySm,
    color: theme.colors.onErrorContainer,
  },
  footer: {
    paddingTop: theme.spacing.xs,
  },
});
