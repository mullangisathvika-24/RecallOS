import { formatRelative, excerpt } from '@/lib/format';
import { navigate } from '@/hooks/useRoute';
import type { Memory } from '@/types/memory';
import CategoryTag from '@/components/CategoryTag';

interface MemoryRowProps {
  memory: Memory;
}

export default function MemoryRow({ memory }: MemoryRowProps) {
  const created = new Date(memory.createdAt);
  const day = created.toLocaleDateString(undefined, { day: 'numeric' });
  const month = created.toLocaleDateString(undefined, { month: 'short' });
  const preview = memory.body ? excerpt(memory.body) : 'No details added';

  return (
    <li className="group border-b border-ink-200 first:border-t">
      <button
        type="button"
        onClick={() => navigate(`/memories/${memory.id}`)}
        className="flex w-full items-start gap-5 py-5 text-left transition-colors hover:bg-white/70 sm:px-3"
      >
        <div className="hidden w-12 shrink-0 flex-col items-center pt-0.5 text-center sm:flex">
          <span className="font-display text-2xl leading-none text-ink-800">{day}</span>
          <span className="mt-1 text-[0.7rem] uppercase tracking-wider text-ink-500">{month}</span>
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <CategoryTag category={memory.category} />
            <span className="text-xs text-ink-500">{formatRelative(memory.createdAt)}</span>
          </div>
          <h3 className="font-display text-lg leading-snug text-ink-950 group-hover:text-brand-800">
            {memory.title}
          </h3>
          <p className="text-sm leading-relaxed text-ink-600">{preview}</p>
          {memory.tags.length > 0 && (
            <p className="truncate text-xs text-ink-500">
              {memory.tags.map((tag) => `#${tag}`).join('  ')}
            </p>
          )}
        </div>
      </button>
    </li>
  );
}
