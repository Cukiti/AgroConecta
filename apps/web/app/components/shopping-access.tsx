'use client';

import { z } from '@agroconecta/contracts';
import { useRemote } from './workspace-access';

const shoppingSchema = z.object({ data: z.object({ enabled: z.boolean() }) });

export function useShopping() {
  return useRemote('/shopping', shoppingSchema);
}

export function ShoppingAccess({ children }: { children: React.ReactNode }) {
  const { data, error } = useShopping();
  if (error || data?.data.enabled === false)
    return <p role="status">El módulo de compras de demostración no está disponible.</p>;
  if (!data) return <p role="status">Comprobando disponibilidad…</p>;
  return children;
}
