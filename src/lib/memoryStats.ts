import type { Memory, MemoryCategory } from '@/types/memory';
import { MEMORY_CATEGORIES } from '@/types/memory';

export function countByCategory(memories: Memory[]) {
  const counts = Object.fromEntries(MEMORY_CATEGORIES.map((c) => [c, 0])) as Record<MemoryCategory, number>;
  for (const memory of memories) counts[memory.category] += 1;
  return counts;
}

export function countAddedSince(memories: Memory[], sinceMs: number) {
  return memories.filter((m) => new Date(m.createdAt).getTime() >= sinceMs).length;
}

export interface ActivityItem {
  id: string;
  memoryId: string;
  kind: 'saved' | 'edited';
  title: string;
  at: string;
}

export function buildActivity(memories: Memory[], limit = 6): ActivityItem[] {
  const events: ActivityItem[] = [];
  for (const memory of memories) {
    const edited = new Date(memory.updatedAt).getTime() - new Date(memory.createdAt).getTime() > 1000;
    if (edited) {
      events.push({ id: `${memory.id}-edited`, memoryId: memory.id, kind: 'edited', title: memory.title, at: memory.updatedAt });
    }
    events.push({ id: `${memory.id}-saved`, memoryId: memory.id, kind: 'saved', title: memory.title, at: memory.createdAt });
  }
  return events.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}
