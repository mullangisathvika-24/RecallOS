import { CATEGORY_STYLES } from '@/lib/memoryCategories';
import type { MemoryCategory } from '@/types/memory';

interface CategoryTagProps {
  category: MemoryCategory;
}

export default function CategoryTag({ category }: CategoryTagProps) {
  const style = CATEGORY_STYLES[category];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${style.tag}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {style.label}
    </span>
  );
}
