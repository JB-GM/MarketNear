export type CatalogFilters = { category: string; type: string; distance: string; status: string };
export const emptyFilters: CatalogFilters = { category: '', type: '', distance: '', status: '' };
export function feedPath(query: string, mine: boolean, filters: CatalogFilters): string {
  const params = new URLSearchParams({ limit: '15' });
  if (query.trim()) params.set('q', query.trim());
  if (mine) params.set('mine', 'true');
  for (const key of ['category', 'type', 'distance'] as const) if (filters[key]) params.set(key, filters[key]);
  if (mine && filters.status) params.set('status', filters.status);
  return '/listings?' + params.toString();
}
