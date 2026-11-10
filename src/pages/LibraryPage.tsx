import { useMemo, useState } from 'react';
import { ArrowDownUp, Search, X } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusPanel from '@/components/StatusPanel';
import MemoryRow from '@/components/MemoryRow';
import { navigate } from '@/hooks/useRoute';
import { useMemoryStore } from '@/context/MemoryContext';
import { CATEGORY_STYLES } from '@/lib/memoryCategories';
import { countByCategory } from '@/lib/memoryStats';
import { MEMORY_CATEGORIES, type Memory, type MemoryCategory } from '@/types/memory';

type SortOrder = 'newest' | 'oldest';

interface LibraryPageProps {
  initialCategory: string | null;
}

function matchesQuery(memory: Memory, query: string) {
  const haystack = [memory.title, memory.body, memory.source, memory.category, ...memory.tags]
    .join(' ')
    .toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term));
}

function isCategory(value: string | null): value is MemoryCategory {
  return MEMORY_CATEGORIES.includes(value as MemoryCategory);
}

export default function LibraryPage({ initialCategory }: LibraryPageProps) {
  const { memories, status, error, reload } = useMemoryStore();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<MemoryCategory | null>(isCategory(initialCategory) ? initialCategory : null);
  const [order, setOrder] = useState<SortOrder>('newest');

  const counts = useMemo(() => countByCategory(memories), [memories]);

  const visible = useMemo(() => {
    const filtered = memories.filter(
      (m) => (category === null || m.category === category) && matchesQuery(m, query),
    );
    return order === 'newest' ? filtered : [...filtered].reverse();
  }, [memories, category, query, order]);

  if (status === 'loading' && memories.length === 0) {
    return <StatusPanel kind="loading" title="Loading your library..." />;
  }

  if (status === 'error') {
    return (
      <StatusPanel
        kind="error"
        title="Your library could not be loaded"
        message={error ?? undefined}
        action={
          <button type="button" onClick={() => void reload()} className="btn-secondary">
            Try again
          </button>
        }
      />
    );
  }

  const filtersActive = query.trim() !== '' || category !== null;

  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Everything you have kept"
        description="Search across titles, details, tags and sources. Filter by category or change the order."
      />

      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
            <label htmlFor="library-search" className="sr-only">
              Search memories
            </label>
            <input
              id="library-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search titles, details, tags"
              className="field py-3 pl-10 pr-10 [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink-400 hover:text-ink-700"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setOrder((current) => (current === 'newest' ? 'oldest' : 'newest'))}
            className="btn-secondary self-start sm:self-auto"
          >
            <ArrowDownUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            {order === 'newest' ? 'Newest first' : 'Oldest first'}
          </button>
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-2 border-b border-ink-200 pb-4" role="group" aria-label="Filter by category">
          <CategoryFilter label="All" count={memories.length} active={category === null} onSelect={() => setCategory(null)} />
          {MEMORY_CATEGORIES.map((item) => (
            <CategoryFilter
              key={item}
              label={CATEGORY_STYLES[item].label}
              dot={CATEGORY_STYLES[item].dot}
              count={counts[item]}
              active={category === item}
              onSelect={() => setCategory(item)}
            />
          ))}
        </div>
      </div>

      <p className="mt-6 text-sm text-ink-500" aria-live="polite">
        {filtersActive
          ? `${visible.length} of ${memories.length} memories match`
          : `${memories.length} ${memories.length === 1 ? 'memory' : 'memories'}`}
      </p>

      {memories.length === 0 ? (
        <div className="mt-8">
          <StatusPanel
            kind="empty"
            title="Your library is empty"
            message="Memories you save will appear here, ready to search and organise."
            action={
              <button type="button" onClick={() => navigate('/new')} className="btn-primary">
                Save a memory
              </button>
            }
          />
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-8">
          <StatusPanel
            kind="empty"
            title="Nothing matches these filters"
            message="Try a different word, or clear the search and category filter."
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory(null);
                }}
                className="btn-secondary"
              >
                Clear filters
              </button>
            }
          />
        </div>
      ) : (
        <ul className="mt-4">
          {visible.map((memory) => (
            <MemoryRow key={memory.id} memory={memory} />
          ))}
        </ul>
      )}
    </>
  );
}

interface CategoryFilterProps {
  label: string;
  dot?: string;
  count: number;
  active: boolean;
  onSelect: () => void;
}

function CategoryFilter({ label, dot, count, active, onSelect }: CategoryFilterProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={`inline-flex items-center gap-2 border-b-2 pb-2 text-sm transition-colors ${
        active
          ? 'border-brand-600 font-medium text-ink-950'
          : 'border-transparent text-ink-500 hover:text-ink-800'
      }`}
    >
      {dot && <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden="true" />}
      {label}
      <span className="tabular-nums text-xs text-ink-400">{count}</span>
    </button>
  );
}
