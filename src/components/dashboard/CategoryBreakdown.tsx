import { CATEGORY_STYLES } from '@/lib/memoryCategories';
import { MEMORY_CATEGORIES, type Memory } from '@/types/memory';
import { countByCategory } from '@/lib/memoryStats';
import { navigate } from '@/hooks/useRoute';

interface CategoryBreakdownProps {
  memories: Memory[];
}

export default function CategoryBreakdown({ memories }: CategoryBreakdownProps) {
  const counts = countByCategory(memories);
  const max = Math.max(1, ...Object.values(counts));

  return (
    <section className="space-y-4" aria-labelledby="category-breakdown-title">
      <h2 id="category-breakdown-title" className="eyebrow">
        Categories
      </h2>
      <ul className="space-y-1">
        {MEMORY_CATEGORIES.map((category) => {
          const count = counts[category];
          const style = CATEGORY_STYLES[category];
          return (
            <li key={category}>
              <button
                type="button"
                onClick={() => navigate(`/library?category=${category}`)}
                className="group flex w-full items-center gap-4 rounded-md px-2 py-2 text-left transition-colors hover:bg-white"
              >
                <span className="w-24 shrink-0 text-sm text-ink-700 group-hover:text-ink-950">{style.label}</span>
                <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-ink-100" aria-hidden="true">
                  <span
                    className={`absolute inset-y-0 left-0 rounded-full transition-all duration-500 ${style.bar}`}
                    style={{ width: `${(count / max) * 100}%` }}
                  />
                </span>
                <span className="w-6 text-right text-sm tabular-nums text-ink-500">{count}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
