import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { listMemories } from '@/services/memoryService';
import type { Memory } from '@/types/memory';

type LoadStatus = 'loading' | 'ready' | 'error';

interface MemoryContextValue {
  memories: Memory[];
  status: LoadStatus;
  error: string | null;
  reload: () => Promise<void>;
}

const MemoryContext = createContext<MemoryContextValue | null>(null);

export function MemoryProvider({ children }: { children: ReactNode }) {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setStatus((current) => (current === 'ready' ? 'ready' : 'loading'));
    try {
      const rows = await listMemories();
      setMemories(rows);
      setError(null);
      setStatus('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while loading memories');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const value = useMemo(
    () => ({ memories, status, error, reload }),
    [memories, status, error, reload],
  );

  return <MemoryContext.Provider value={value}>{children}</MemoryContext.Provider>;
}

export function useMemoryStore() {
  const context = useContext(MemoryContext);
  if (!context) throw new Error('useMemoryStore must be used inside MemoryProvider');
  return context;
}
