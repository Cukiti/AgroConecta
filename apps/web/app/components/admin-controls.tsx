'use client';

import { z, productPrivateSchema } from '@agroconecta/contracts';
import { PixelButton } from './pixel-controls';

export const adminPageSchema = z.object({ page: z.number(), total: z.number(), totalPages: z.number() });
export const adminProductListSchema = z.object({ data: z.array(productPrivateSchema), meta: adminPageSchema });

export function AdminPagination({ page, totalPages, setPage }: {
  page: number;
  totalPages: number;
  setPage: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav className="admin-pagination" aria-label="Paginación">
      <PixelButton icon="previous" variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</PixelButton>
      <span>Página {page} de {totalPages}</span>
      <PixelButton icon="next" variant="secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Siguiente</PixelButton>
    </nav>
  );
}

export function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join('').toUpperCase();
}
