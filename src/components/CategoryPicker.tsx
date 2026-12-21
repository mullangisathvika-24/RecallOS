import { Sparkles, Check } from 'lucide-react';
import { CATEGORY_STYLES } from '@/lib/memoryCategories';
import { MEMORY_CATEGORIES, type MemoryCategory } from '@/types/memory';

export type SuggestionState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'suggested'; category: MemoryCategory }
  | { status: 'unavailable' }
  | { status: 'error'; message: string };

interface CategoryPickerProps {
  value: MemoryCategory;
  onChange: (category: MemoryCategory) => void;
  suggestion: SuggestionState;
  onRequestSuggestion: () => void;
  onUseSuggestion: (category: MemoryCategory) => void;
  canSuggest: boolean;
}

export default function CategoryPicker({
  value,
  onChange,
  suggestion,
  onRequestSuggestion,
  onUseSuggestion,
  canSuggest,
}: CategoryPickerProps) {
  const suggestedDifferent = suggestion.status === 'suggested' && suggestion.category !== value;

  return (
    <fieldset className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <legend className="text-sm font-medium text-ink-800">Category</legend>
        <button
          type="button"
          onClick={onRequestSuggestion}
          disabled={!canSuggest || suggestion.status === 'loading'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 transition-colors hover:text-brand-900 disabled:cursor-not-allowed disabled:text-ink-400"
        >
          <Sparkles className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          {suggestion.status === 'loading' ? 'Suggesting...' : 'Suggest with AI'}
        </button>
      </div>

      <div role="radiogroup" aria-label="Category" className="flex flex-wrap gap-2">
        {MEMORY_CATEGORIES.map((category) => {
          const selected = category === value;
          const style = CATEGORY_STYLES[category];
          return (
            <button
              key={category}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(category)}
              className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors ${
                selected
                  ? 'border-brand-600 bg-brand-50 font-medium text-brand-900'
                  : 'border-ink-200 bg-white text-ink-700 hover:border-ink-300'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${style.dot}`} aria-hidden="true" />
              {style.label}
            </button>
          );
        })}
      </div>

      <AiSuggestionNote
        suggestion={suggestion}
        suggestedDifferent={suggestedDifferent}
        onUseSuggestion={onUseSuggestion}
      />
    </fieldset>
  );
}

interface AiSuggestionNoteProps {
  suggestion: SuggestionState;
  suggestedDifferent: boolean;
  onUseSuggestion: (category: MemoryCategory) => void;
}

function AiSuggestionNote({ suggestion, suggestedDifferent, onUseSuggestion }: AiSuggestionNoteProps) {
  if (suggestion.status === 'unavailable') {
    return (
      <p className="text-sm text-ink-500">
        AI category suggestions need the AI service to be configured. You can choose a category yourself.
      </p>
    );
  }
  if (suggestion.status === 'error') {
    return <p className="text-sm text-danger-700">{suggestion.message}</p>;
  }
  if (suggestion.status === 'suggested') {
    const label = CATEGORY_STYLES[suggestion.category].label;
    if (!suggestedDifferent) {
      return (
        <p className="inline-flex items-center gap-1.5 text-sm text-success-700">
          <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          AI agrees this belongs in {label}
        </p>
      );
    }
    return (
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-600">
        AI suggests <span className="font-medium text-ink-900">{label}</span>
        <button
          type="button"
          onClick={() => onUseSuggestion(suggestion.category)}
          className="font-medium text-brand-700 underline-offset-4 hover:underline"
        >
          Use this category
        </button>
      </p>
    );
  }
  return null;
}
