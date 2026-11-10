import type { MemoryCategory } from '@/types/memory';

interface CategoryStyle {
  label: MemoryCategory;
  description: string;
  dot: string;
  tag: string;
  bar: string;
}

export const CATEGORY_STYLES: Record<MemoryCategory, CategoryStyle> = {
  Learning: {
    label: 'Learning',
    description: 'Knowledge, skills and things you figured out',
    dot: 'bg-sand-500',
    tag: 'bg-sand-50 text-sand-700 ring-sand-200',
    bar: 'bg-sand-400',
  },
  Decisions: {
    label: 'Decisions',
    description: 'Choices made and the reasoning behind them',
    dot: 'bg-slate-500',
    tag: 'bg-slate-50 text-slate-700 ring-slate-100',
    bar: 'bg-slate-500',
  },
  Projects: {
    label: 'Projects',
    description: 'Work, builds and initiatives in progress',
    dot: 'bg-brand-500',
    tag: 'bg-brand-50 text-brand-800 ring-brand-100',
    bar: 'bg-brand-500',
  },
  Experiences: {
    label: 'Experiences',
    description: 'Events and moments worth remembering',
    dot: 'bg-clay-500',
    tag: 'bg-clay-50 text-clay-700 ring-clay-100',
    bar: 'bg-clay-400',
  },
  Goals: {
    label: 'Goals',
    description: 'Intentions, targets and commitments',
    dot: 'bg-olive-500',
    tag: 'bg-olive-50 text-olive-700 ring-olive-100',
    bar: 'bg-olive-500',
  },
  Personal: {
    label: 'Personal',
    description: 'Private facts and details about your life',
    dot: 'bg-rose-500',
    tag: 'bg-rose-50 text-rose-700 ring-rose-100',
    bar: 'bg-rose-500',
  },
  Other: {
    label: 'Other',
    description: 'Anything that does not fit elsewhere',
    dot: 'bg-ink-400',
    tag: 'bg-ink-50 text-ink-700 ring-ink-200',
    bar: 'bg-ink-400',
  },
};
