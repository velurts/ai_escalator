import type { ListQueryParams, PaginatedResponse } from '@/modules/shared/types';

export async function simulateLatency(ms = 140): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export function applySearchFilter<T>(
  items: T[],
  search: string | undefined,
  fields: Array<keyof T>
): T[] {
  if (!search || !search.trim()) return items;
  const q = search.trim().toLowerCase();
  return items.filter((item) =>
    fields.some((field) => {
      const value = item[field];
      return value !== null && value !== undefined && String(value).toLowerCase().includes(q);
    })
  );
}

export function applySorting<T>(
  items: T[],
  sortBy?: string,
  sortOrder: 'asc' | 'desc' = 'asc'
): T[] {
  if (!sortBy) return items;
  const copied = [...items];
  copied.sort((a, b) => {
    const recordA = a as Record<string, unknown>;
    const recordB = b as Record<string, unknown>;
    const valA = recordA[sortBy];
    const valB = recordB[sortBy];
    if (valA === valB) return 0;
    if (valA === null || valA === undefined) return 1;
    if (valB === null || valB === undefined) return -1;
    const comparison =
      typeof valA === 'number' && typeof valB === 'number'
        ? valA - valB
        : String(valA).localeCompare(String(valB));
    return sortOrder === 'asc' ? comparison : -comparison;
  });
  return copied;
}

export function paginate<T>(items: T[], params?: ListQueryParams): PaginatedResponse<T> {
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.max(1, params?.pageSize ?? 10);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
  };
}
