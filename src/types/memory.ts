export const MEMORY_CATEGORIES = [
  'Learning',
  'Decisions',
  'Projects',
  'Experiences',
  'Goals',
  'Personal',
  'Other',
] as const;

export type MemoryCategory = (typeof MEMORY_CATEGORIES)[number];
export type CategorySource = 'manual' | 'ai';
export type MemorySourceType = 'text' | 'document' | 'voice';

export interface Memory {
  id: string;
  title: string;
  body: string;
  category: MemoryCategory;
  categorySource: CategorySource;
  tags: string[];
  source: string;
  sourceType: MemorySourceType;
  createdAt: string;
  updatedAt: string;
}

export interface MemoryInput {
  title: string;
  body: string;
  category: MemoryCategory;
  categorySource: CategorySource;
  tags: string[];
  source: string;
  sourceType: MemorySourceType;
}

export interface MemoryReference {
  id: string;
  title: string;
  category: MemoryCategory;
  createdAt: string;
  excerpt: string;
}
