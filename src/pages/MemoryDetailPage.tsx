import { useState } from 'react';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import CategoryTag from '@/components/CategoryTag';
import MemoryForm from '@/components/MemoryForm';
import StatusPanel from '@/components/StatusPanel';
import { navigate } from '@/hooks/useRoute';
import { useMemoryStore } from '@/context/MemoryContext';
import { useToast } from '@/context/ToastContext';
import { formatDateTime } from '@/lib/format';
import { deleteMemory, updateMemory } from '@/services/memoryService';
import type { MemoryInput, MemorySourceType } from '@/types/memory';

const SOURCE_TYPE_LABEL: Record<MemorySourceType, string> = {
  text: 'Typed note',
  document: 'Imported document',
  voice: 'Voice note',
};

interface MemoryDetailPageProps {
  id: string;
}

export default function MemoryDetailPage({ id }: MemoryDetailPageProps) {
  const { memories, status, error, reload } = useMemoryStore();
  const { notify } = useToast();
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const memory = memories.find((m) => m.id === id);

  if (!memory) {
    if (status === 'loading') return <StatusPanel kind="loading" title="Loading memory..." />;
    if (status === 'error') {
      return (
        <StatusPanel
          kind="error"
          title="This memory could not be loaded"
          message={error ?? undefined}
          action={
            <button type="button" onClick={() => void reload()} className="btn-secondary">
              Try again
            </button>
          }
        />
      );
    }
    return (
      <StatusPanel
        kind="empty"
        title="This memory is not in your library"
        message="It may have been deleted."
        action={
          <button type="button" onClick={() => navigate('/library')} className="btn-secondary">
            Back to library
          </button>
        }
      />
    );
  }

  const edited = new Date(memory.updatedAt).getTime() - new Date(memory.createdAt).getTime() > 1000;

  async function handleUpdate(input: MemoryInput) {
    await updateMemory(memory!.id, input);
    await reload();
    setEditing(false);
    notify('Changes saved');
  }

  async function handleDelete() {
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteMemory(memory!.id);
      await reload();
      notify('Memory deleted');
      navigate('/library');
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'The memory could not be deleted. Try again.');
      setDeleting(false);
    }
  }

  return (
    <article className="space-y-10">
      <button
        type="button"
        onClick={() => navigate('/library')}
        className="inline-flex items-center gap-2 text-sm text-ink-600 transition-colors hover:text-ink-950"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        Back to library
      </button>

      {editing ? (
        <section className="space-y-8">
          <header className="space-y-3">
            <p className="eyebrow">Editing</p>
            <h1 className="font-display text-3xl text-ink-950">{memory.title}</h1>
          </header>
          <div className="max-w-2xl">
            <MemoryForm
              key={memory.updatedAt}
              initial={memory}
              submitLabel="Save changes"
              onSubmit={handleUpdate}
              onCancel={() => setEditing(false)}
            />
          </div>
        </section>
      ) : (
        <>
          <header className="space-y-5 border-b border-ink-200 pb-8">
            <div className="flex flex-wrap items-center gap-3">
              <CategoryTag category={memory.category} />
              <span className="text-xs text-ink-500">
                {memory.categorySource === 'ai' ? 'Category suggested by AI' : 'Category chosen by you'}
              </span>
            </div>
            <h1 className="font-display text-3xl leading-tight text-ink-950 sm:text-4xl">{memory.title}</h1>
            <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
              <MetaItem label="Saved" value={formatDateTime(memory.createdAt)} />
              {edited && <MetaItem label="Last edited" value={formatDateTime(memory.updatedAt)} />}
              <MetaItem label="Source" value={memory.source} />
              <MetaItem label="Type" value={SOURCE_TYPE_LABEL[memory.sourceType]} />
            </dl>
          </header>

          <section className="max-w-2xl space-y-4">
            <p className="eyebrow">Details</p>
            {memory.body ? (
              <p className="whitespace-pre-wrap text-base leading-[1.6] text-ink-800">{memory.body}</p>
            ) : (
              <p className="text-sm text-ink-500">No details were added to this memory.</p>
            )}
            {memory.tags.length > 0 && (
              <ul className="flex flex-wrap gap-x-4 gap-y-1 pt-2 text-sm text-ink-600">
                {memory.tags.map((tag) => (
                  <li key={tag}>#{tag}</li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-4 border-t border-ink-200 pt-8">
            {!confirmingDelete ? (
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => setEditing(true)} className="btn-secondary">
                  <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  Edit memory
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="btn-secondary text-danger-700 hover:border-danger-500 hover:text-danger-700"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  Delete
                </button>
              </div>
            ) : (
              <div className="max-w-xl space-y-4 border-l-2 border-danger-500 pl-5">
                <p className="font-medium text-ink-900">Delete this memory permanently?</p>
                <p className="text-sm text-ink-600">It will be removed from your library and recall results. This cannot be undone.</p>
                {deleteError && (
                  <p role="alert" className="text-sm text-danger-700">
                    {deleteError}
                  </p>
                )}
                <div className="flex flex-wrap gap-3">
                  <button type="button" onClick={handleDelete} disabled={deleting} className="btn-danger">
                    {deleting ? 'Deleting...' : 'Yes, delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    disabled={deleting}
                    className="btn-secondary"
                  >
                    Keep memory
                  </button>
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </article>
  );
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <dt className="text-ink-500">{label}:</dt>
      <dd className="text-ink-800">{value}</dd>
    </div>
  );
}
