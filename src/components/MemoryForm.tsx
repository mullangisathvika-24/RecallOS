import { useState, type FormEvent } from 'react';
import { FileText, Loader2 } from 'lucide-react';
import CategoryPicker, { type SuggestionState } from '@/components/CategoryPicker';
import { suggestCategory } from '@/services/memoryAiService';
import type { CategorySource, Memory, MemoryCategory, MemoryInput, MemorySourceType } from '@/types/memory';

const TEXT_FILE_PATTERN = /\.(txt|md|markdown|csv|json|log)$/i;
const MAX_DOCUMENT_BYTES = 1_000_000;
const AUTO_SUGGEST_MIN_LENGTH = 30;

interface MemoryFormProps {
  initial?: Memory;
  submitLabel: string;
  onSubmit: (input: MemoryInput) => Promise<void>;
  onCancel?: () => void;
}

function parseTags(raw: string) {
  const tags = raw
    .split(',')
    .map((tag) => tag.trim().toLowerCase().slice(0, 30))
    .filter(Boolean);
  return [...new Set(tags)].slice(0, 10);
}

export default function MemoryForm({ initial, submitLabel, onSubmit, onCancel }: MemoryFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [body, setBody] = useState(initial?.body ?? '');
  const [category, setCategory] = useState<MemoryCategory>(initial?.category ?? 'Other');
  const [categorySource, setCategorySource] = useState<CategorySource>(initial?.categorySource ?? 'manual');
  const [tagText, setTagText] = useState(initial?.tags.join(', ') ?? '');
  const [source, setSource] = useState(initial?.source ?? '');
  const [sourceType, setSourceType] = useState<MemorySourceType>(initial?.sourceType ?? 'text');
  const [categoryTouched, setCategoryTouched] = useState(Boolean(initial));
  const [suggestion, setSuggestion] = useState<SuggestionState>({ status: 'idle' });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reading, setReading] = useState(false);

  const canSuggest = title.trim().length > 0 || body.trim().length > 0;

  async function requestSuggestion(auto: boolean) {
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (!cleanTitle && !cleanBody) return;
    setSuggestion({ status: 'loading' });
    try {
      const result = await suggestCategory(cleanTitle, cleanBody);
      if (!result.configured || !result.category) {
        setSuggestion({ status: 'unavailable' });
        return;
      }
      setSuggestion({ status: 'suggested', category: result.category });
      if (auto && !categoryTouched) {
        setCategory(result.category);
        setCategorySource('ai');
      }
    } catch (err) {
      setSuggestion({
        status: 'error',
        message: err instanceof Error ? err.message : 'The category suggestion failed. Try again.',
      });
    }
  }

  function handleBodyBlur() {
    if (!categoryTouched && body.trim().length >= AUTO_SUGGEST_MIN_LENGTH && suggestion.status === 'idle') {
      void requestSuggestion(true);
    }
  }

  function chooseCategory(next: MemoryCategory) {
    setCategory(next);
    setCategorySource('manual');
    setCategoryTouched(true);
  }

  function useSuggestion(next: MemoryCategory) {
    setCategory(next);
    setCategorySource('ai');
  }

  async function handleFile(file: File) {
    setError(null);
    setNotice(null);
    if (!TEXT_FILE_PATTERN.test(file.name)) {
      setError('This file type is not supported yet. Paste the text of PDF or Word documents instead.');
      return;
    }
    if (file.size > MAX_DOCUMENT_BYTES) {
      setError('This document is larger than 1 MB. Split it into smaller files or paste the key parts.');
      return;
    }
    setReading(true);
    try {
      const text = (await file.text()).trim();
      if (!text) {
        setError('This document has no readable text.');
        return;
      }
      const documentName = file.name.replace(/\.[^.]+$/, '');
      setBody((current) => (current.trim() ? `${current.trim()}\n\n${text}` : text));
      if (!title.trim()) setTitle(documentName.slice(0, 200));
      setSource(file.name);
      setSourceType('document');
      setNotice(`Imported text from ${file.name}. Review it before saving.`);
    } catch {
      setError('The document could not be read. Try saving it as a plain text file.');
    } finally {
      setReading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Give this memory a title so you can find it later.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        title: cleanTitle,
        body: body.trim(),
        category,
        categorySource,
        tags: parseTags(tagText),
        source: source.trim() || (sourceType === 'document' ? 'Document' : 'Typed note'),
        sourceType,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The memory could not be saved. Try again.');
      setSubmitting(false);
    }
  }

  const inputId = (name: string) => `memory-${initial?.id ?? 'new'}-${name}`;

  return (
    <form onSubmit={handleSubmit} className="space-y-8" noValidate>
      {!initial && (
        <div className="space-y-3 border-b border-ink-200 pb-8">
          <label htmlFor={inputId('file')} className="flex w-full cursor-pointer flex-col gap-1 rounded-md border border-dashed border-ink-300 bg-white/60 px-5 py-4 transition-colors hover:border-brand-500 hover:bg-white">
            <span className="inline-flex items-center gap-2 text-sm font-medium text-ink-800">
              {reading ? (
                <Loader2 className="h-4 w-4 animate-spin text-brand-600" aria-hidden="true" />
              ) : (
                <FileText className="h-4 w-4 text-brand-700" strokeWidth={1.75} aria-hidden="true" />
              )}
              {reading ? 'Reading document...' : 'Import a text document'}
            </span>
            <span className="text-xs text-ink-500">.txt, .md, .csv or .json up to 1 MB. The text fills in below.</span>
            <input
              id={inputId('file')}
              type="file"
              accept=".txt,.md,.markdown,.csv,.json,.log,text/plain,text/markdown,text/csv,application/json"
              className="sr-only"
              disabled={reading}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) void handleFile(file);
              }}
            />
          </label>
        </div>
      )}

      <div className="space-y-2">
        <label htmlFor={inputId('title')} className="text-sm font-medium text-ink-800">
          Title
        </label>
        <input
          id={inputId('title')}
          type="text"
          value={title}
          maxLength={200}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="What is this memory about?"
          className="field font-display text-lg"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor={inputId('body')} className="text-sm font-medium text-ink-800">
          Details
        </label>
        <textarea
          id={inputId('body')}
          value={body}
          rows={9}
          onChange={(event) => setBody(event.target.value)}
          onBlur={handleBodyBlur}
          placeholder="Write what you want to remember: the facts, the reasoning, the next steps."
          className="field resize-y leading-relaxed"
        />
      </div>

      <CategoryPicker
        value={category}
        onChange={chooseCategory}
        suggestion={suggestion}
        onRequestSuggestion={() => void requestSuggestion(false)}
        onUseSuggestion={useSuggestion}
        canSuggest={canSuggest}
      />

      <div className="grid gap-8 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor={inputId('tags')} className="text-sm font-medium text-ink-800">
            Tags <span className="font-normal text-ink-500">(optional)</span>
          </label>
          <input
            id={inputId('tags')}
            type="text"
            value={tagText}
            onChange={(event) => setTagText(event.target.value)}
            placeholder="react, client, q3"
            className="field"
          />
          <p className="text-xs text-ink-500">Separate tags with commas.</p>
        </div>

        <div className="space-y-2">
          <label htmlFor={inputId('source')} className="text-sm font-medium text-ink-800">
            Source <span className="font-normal text-ink-500">(optional)</span>
          </label>
          <input
            id={inputId('source')}
            type="text"
            value={source}
            maxLength={200}
            onChange={(event) => setSource(event.target.value)}
            placeholder="Typed note"
            className="field"
          />
          <p className="text-xs text-ink-500">Where this came from, such as a book, meeting or course.</p>
        </div>
      </div>

      {notice && !error && (
        <p role="status" className="text-sm text-success-700">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="border-l-2 border-danger-500 pl-3 text-sm text-danger-700">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-ink-200 pt-6 sm:flex-row sm:justify-end">
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-secondary" disabled={submitting}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn-primary" disabled={submitting || reading}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
