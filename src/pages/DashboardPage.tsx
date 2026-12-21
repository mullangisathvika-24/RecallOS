import { ArrowRight } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusPanel from '@/components/StatusPanel';
import MemoryRow from '@/components/MemoryRow';
import RecallEntry from '@/components/dashboard/RecallEntry';
import CategoryBreakdown from '@/components/dashboard/CategoryBreakdown';
import ActivityFeed from '@/components/dashboard/ActivityFeed';
import { navigate } from '@/hooks/useRoute';
import { useMemoryStore } from '@/context/MemoryContext';
import { countAddedSince } from '@/lib/memoryStats';

const WEEK_MS = 7 * 86400000;

function greeting(date: Date) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const { memories, status, error, reload } = useMemoryStore();
  const now = new Date();
  const today = now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  if (status === 'loading' && memories.length === 0) {
    return <StatusPanel kind="loading" title="Loading your memories..." />;
  }

  if (status === 'error') {
    return (
      <StatusPanel
        kind="error"
        title="Your memories could not be loaded"
        message={error ?? undefined}
        action={
          <button type="button" onClick={() => void reload()} className="btn-secondary">
            Try again
          </button>
        }
      />
    );
  }

  const addedThisWeek = countAddedSince(memories, now.getTime() - WEEK_MS);
  const recent = memories.slice(0, 5);

  return (
    <>
      <PageHeader
        eyebrow={today}
        title={`${greeting(now)}.`}
        description={
          memories.length === 0
            ? 'Nothing is saved yet. Start with one thing you learned, decided or want to keep.'
            : `You have ${memories.length} ${memories.length === 1 ? 'memory' : 'memories'}, with ${addedThisWeek} added in the last 7 days.`
        }
        actions={
          <button type="button" onClick={() => navigate('/new')} className="btn-primary">
            New memory
          </button>
        }
      />

      <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="min-w-0 space-y-12 lg:col-span-7">
          <RecallEntry />

          <section aria-labelledby="recent-title" className="space-y-2">
            <div className="flex items-baseline justify-between gap-4 pb-3">
              <h2 id="recent-title" className="eyebrow">
                Recently added
              </h2>
              {memories.length > 0 && (
                <button
                  type="button"
                  onClick={() => navigate('/library')}
                  className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
                >
                  All memories
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
            {recent.length === 0 ? (
              <StatusPanel
                kind="empty"
                title="No memories yet"
                message="Capture a note or import a text document and it will appear here."
                action={
                  <button type="button" onClick={() => navigate('/new')} className="btn-secondary">
                    Save your first memory
                  </button>
                }
              />
            ) : (
              <ul>
                {recent.map((memory) => (
                  <MemoryRow key={memory.id} memory={memory} />
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="min-w-0 space-y-12 lg:col-span-5 lg:border-l lg:border-ink-200 lg:pl-10">
          <dl className="grid grid-cols-2 gap-6">
            <div className="space-y-1">
              <dt className="eyebrow">Total</dt>
              <dd className="font-display text-5xl tabular-nums text-ink-950">{memories.length}</dd>
            </div>
            <div className="space-y-1">
              <dt className="eyebrow">Last 7 days</dt>
              <dd className="font-display text-5xl tabular-nums text-ink-950">{addedThisWeek}</dd>
            </div>
          </dl>

          <CategoryBreakdown memories={memories} />
          <ActivityFeed memories={memories} />
        </aside>
      </div>
    </>
  );
}
