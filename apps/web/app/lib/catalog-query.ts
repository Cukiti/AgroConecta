import { productSearchQuerySchema, uuidSchema } from '@agroconecta/contracts';

export const emptyProductFilters = {
  q: '',
  categoryId: '',
  availability: '',
  location: '',
  minPrice: '',
  maxPrice: '',
  sort: 'recent',
  page: '1',
};

export type ProductFilters = typeof emptyProductFilters;

export function catalogApiPath(filters: ProductFilters) {
  const query = new URLSearchParams({ pageSize: '12' });
  for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value);
  return `/catalog?${query}`;
}

export function catalogHref(filters: Partial<ProductFilters>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters))
    if (value && value !== emptyProductFilters[key as keyof ProductFilters]) query.set(key, value);
  return query.size ? `/productos?${query}` : '/productos';
}

export function readProductFilters(params: Record<string, string | string[] | undefined>) {
  const entries = Object.keys(emptyProductFilters)
    .flatMap((key) => {
      const value = params[key];
      return typeof value === 'string' && value.trim() ? [[key, value.trim()]] : [];
    });
  const result = productSearchQuerySchema.safeParse(Object.fromEntries(entries));
  if (!result.success) return emptyProductFilters;
  const { q, categoryId, availability, location, minPrice, maxPrice, sort, page } = result.data;
  return {
    q: q ?? '',
    categoryId: categoryId ?? '',
    availability: availability ?? '',
    location: location ?? '',
    minPrice: minPrice ?? '',
    maxPrice: maxPrice ?? '',
    sort: sort ?? 'recent',
    page: String(page),
  };
}

export function catalogReturnHref(value: unknown) {
  if (typeof value !== 'string') return '/productos';
  if (value.startsWith('/productores/') && uuidSchema.safeParse(value.slice('/productores/'.length)).success)
    return value;
  if (!value.startsWith('/productos?')) return '/productos';
  const query = new URLSearchParams(value.slice('/productos?'.length));
  return catalogHref(readProductFilters(Object.fromEntries(query)));
}
