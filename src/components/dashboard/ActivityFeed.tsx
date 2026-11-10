import { formatRelative } from '@/lib/format';
import { buildActivity } from '@/lib/memoryStats';
import { navigate } from '@/hooks/useRoute';
import type { Memory } from '@/types/memory';

interface ActivityFeedProps {
  memories: Memory[];
}

export default function ActivityFeed({ memories }: ActivityFeedProps) {
  const items = buildActivity(memories);

  return (
    <section className="space-y-4" aria-labelledby="activity-title">
      <h2 id="activity-title" className="eyebrow">
        Recent activity
      </h2>
      {items.length === 0 ? (
        <p className="text-sm text-ink-500">Saves and edits will appear here.</p>
      ) : (
        <ol className="relative space-y-4 border-l border-ink-200 pl-5">
          {items.map((item) => (
            <li key={item.id} className="relative">
              <span
                className={`absolute -left-[25px] top-1.5 h-2 w-2 rounded-full ring-4 ring-paper ${
                  item.kind === 'saved' ? 'bg-brand-600' : 'bg-sand-500'
                }`}
                aria-hidden="true"
              />
              <p className="text-sm text-ink-700">
                {item.kind === 'saved' ? 'Saved' : 'Edited'}{' '}
                <button
                  type="button"
                  onClick={() => navigate(`/memories/${item.memoryId}`)}
                  className="font-medium text-ink-900 underline-offset-4 hover:underline"
                >
                  {item.title}
                </button>
              </p>
              <p className="text-xs text-ink-500">{formatRelative(item.at)}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
