'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { z } from '@agroconecta/contracts';
import { PixelButton } from './pixel-controls';
import { useRemote } from './workspace-access';

const shoppingSchema = z.object({ data: z.object({ enabled: z.boolean() }) });

type ShoppingState = ReturnType<typeof useRemote<z.infer<typeof shoppingSchema>>>;
const ShoppingContext = createContext<ShoppingState | null>(null);

export function ShoppingProvider({ children }: { children: ReactNode }) {
  const shopping = useRemote('/shopping', shoppingSchema);
  return <ShoppingContext.Provider value={shopping}>{children}</ShoppingContext.Provider>;
}

export function useShopping() {
  const shopping = useContext(ShoppingContext);
  if (!shopping) throw new Error('ShoppingProvider requerido');
  return shopping;
}

export function ShoppingAccess({ children }: { children: React.ReactNode }) {
  const { data, error, reload } = useShopping();
  if (error) return (
    <div className="notice">
      <p role="alert">No pudimos comprobar si las compras están disponibles.</p>
      <PixelButton type="button" icon="refresh" variant="secondary" onClick={reload}>Reintentar</PixelButton>
    </div>
  );
  if (data?.data.enabled === false)
    return <p role="status">Las compras no están disponibles en este momento.</p>;
  if (!data) return <p role="status">Comprobando disponibilidad…</p>;
  return children;
}
