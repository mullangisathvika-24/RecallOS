import { supabase } from '@/lib/supabase';
import type { Memory, MemoryInput, MemoryCategory, CategorySource, MemorySourceType } from '@/types/memory';

interface MemoryRow {
  id: string;
  title: string;
  body: string;
  category: MemoryCategory;
  category_source: CategorySource;
  tags: string[];
  source: string;
  source_type: MemorySourceType;
  created_at: string;
  updated_at: string;
}

const COLUMNS = 'id, title, body, category, category_source, tags, source, source_type, created_at, updated_at';

function toMemory(row: MemoryRow): Memory {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    category: row.category,
    categorySource: row.category_source,
    tags: row.tags,
    source: row.source,
    sourceType: row.source_type,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toRow(input: MemoryInput) {
  return {
    title: input.title,
    body: input.body,
    category: input.category,
    category_source: input.categorySource,
    tags: input.tags,
    source: input.source,
    source_type: input.sourceType,
  };
}

export async function listMemories(): Promise<Memory[]> {
  const { data, error } = await supabase
    .from('memories')
    .select(COLUMNS)
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load memories: ${error.message}`);
  return (data as MemoryRow[]).map(toMemory);
}

export async function createMemory(input: MemoryInput): Promise<Memory> {
  const { data, error } = await supabase
    .from('memories')
    .insert(toRow(input))
    .select(COLUMNS)
    .single();
  if (error) throw new Error(`Could not save this memory: ${error.message}`);
  return toMemory(data as MemoryRow);
}

export async function updateMemory(id: string, input: MemoryInput): Promise<Memory> {
  const { data, error } = await supabase
    .from('memories')
    .update({ ...toRow(input), updated_at: new Date().toISOString() })
    .eq('id', id)
    .select(COLUMNS)
    .maybeSingle();
  if (error) throw new Error(`Could not update this memory: ${error.message}`);
  if (!data) throw new Error('This memory no longer exists');
  return toMemory(data as MemoryRow);
}

export async function deleteMemory(id: string): Promise<void> {
  const { error } = await supabase.from('memories').delete().eq('id', id);
  if (error) throw new Error(`Could not delete this memory: ${error.message}`);
}
