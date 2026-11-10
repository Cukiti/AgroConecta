'use client';

import { z, approvalStatusSchema } from '@agroconecta/contracts';
import { useAuth } from './auth-provider';
import { PixelButton, PixelLink } from './pixel-controls';
import { ScreenLead } from './screen-lead';
import { producerStates, useRemote } from './workspace-access';

const overviewSchema = z.object({
  data: z.object({
    businessName: z.string(),
    approvalStatus: approvalStatusSchema,
    active: z.number().int().nonnegative(),
    soldOut: z.number().int().nonnegative(),
    pendingOrders: z.number().int().nonnegative(),
  }),
});

export function ProducerDashboard() {
  const { session } = useAuth();
  const { data, error, reload } = useRemote('/producer/overview', overviewSchema);
  const overview = data?.data;
  const status = session?.data.producerStatus;
  const canAdd = status === 'pending' || status === 'approved';
  return (
    <>
      <ScreenLead
        title="Panel del productor"
        lead="Publica la mercancía, revisa si está pública o en privado y atiende los pedidos de retiro."
      >
        {canAdd && (
          <PixelLink icon="add-product" className="button" href="/productor/productos/nuevo">
            Publicar producto
          </PixelLink>
        )}
      </ScreenLead>
      <nav className="workspace-actions" aria-label="Panel del productor">
        <PixelLink icon="account" href="/productor/perfil">
          Mi perfil
        </PixelLink>
        <PixelLink icon="catalog" href="/productor/productos">
          Productos e inventario
        </PixelLink>
        <PixelLink icon="view" href="/productor/pedidos">
          Pedidos
        </PixelLink>
      </nav>
      {status && !canAdd && (
        <p className="notice" role="status">
          El estado de tu cuenta es {producerStates[status]}. No puedes añadir ni editar mercancía.
          Puedes consultar lo que ya guardaste en Productos e inventario.
        </p>
      )}
      {error ? (
        <p role="alert">
          {error}{' '}
          <PixelButton icon="refresh" onClick={reload}>
            Reintentar
          </PixelButton>
        </p>
      ) : !overview ? (
        <p role="status">Cargando resumen…</p>
      ) : (
        <section className="account-card">
          <h2>{overview.businessName}</h2>
          <p>{producerStates[overview.approvalStatus]}</p>
          {overview.approvalStatus === 'pending' && (
            <p>
              Puedes preparar el perfil y los productos en privado mientras se revisa tu cuenta.
            </p>
          )}
          <dl>
            <dt>Productos activos</dt>
            <dd>{overview.active}</dd>
            <dt>Productos agotados</dt>
            <dd>{overview.soldOut}</dd>
            <dt>Pedidos pendientes</dt>
            <dd>{overview.pendingOrders}</dd>
          </dl>
          {overview.active === 0 && <p>Aún no tienes productos activos.</p>}
        </section>
      )}
    </>
  );
}
