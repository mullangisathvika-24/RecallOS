import PageHeader from '@/components/PageHeader';
import MemoryForm from '@/components/MemoryForm';
import { navigate } from '@/hooks/useRoute';
import { useMemoryStore } from '@/context/MemoryContext';
import { useToast } from '@/context/ToastContext';
import { createMemory } from '@/services/memoryService';
import type { MemoryInput } from '@/types/memory';

export default function CapturePage() {
  const { reload } = useMemoryStore();
  const { notify } = useToast();

  async function handleSave(input: MemoryInput) {
    const memory = await createMemory(input);
    await reload();
    notify('Memory saved to your library');
    navigate(`/memories/${memory.id}`);
  }

  return (
    <>
      <PageHeader
        eyebrow="New memory"
        title="Capture a memory"
        description="Write down what you learned, decided or want to keep, or import a text document. Categories can be suggested by AI when it is configured."
      />
      <div className="max-w-2xl">
        <MemoryForm submitLabel="Save memory" onSubmit={handleSave} onCancel={() => navigate('/')} />
      </div>
    </>
  );
}
