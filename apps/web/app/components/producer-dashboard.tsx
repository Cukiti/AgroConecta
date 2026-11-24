'use client';

import Link from 'next/link';
import { z, approvalStatusSchema } from '@agroconecta/contracts';
import { useAuth } from './auth-provider';
import { PixelButton, PixelLink } from './pixel-controls';
import { ScreenLead } from './screen-lead';
import { LIVE_REFRESH_MS, producerStates, useRemote } from './workspace-access';

const overviewSchema = z.object({
  data: z.object({
    businessName: z.string(),
    approvalStatus: approvalStatusSchema,
    active: z.number().int().nonnegative(),
    soldOut: z.number().int().nonnegative(),
    pendingOrders: z.number().int().nonnegative(),
    ratingCount: z.number().int().nonnegative(),
    ratingAverage: z.number().nullable(),
  }),
});

export function ProducerDashboard() {
  const { session } = useAuth();
  const { data, error, reload } = useRemote('/producer/overview', overviewSchema, LIVE_REFRESH_MS);
  const overview = data?.data;
  const status = session?.data.producerStatus;
  const canAdd = status === 'pending' || status === 'approved';
  return (
    <>
      <ScreenLead title="Panel del productor" lead="Publica y atiende pedidos.">
        {canAdd && (
          <PixelLink icon="add-product" className="button" href="/productor/productos/nuevo">
            Publicar producto
          </PixelLink>
        )}
      </ScreenLead>
      <nav className="action-hub" aria-label="Panel del productor">
        <PixelLink icon="account" className="secondary action-tile" href="/productor/perfil">
          Mi perfil
        </PixelLink>
        <PixelLink icon="catalog" className="secondary action-tile" href="/productor/entregas">
          Entregas y retiro
        </PixelLink>
        <PixelLink icon="catalog" className="secondary action-tile" href="/productor/productos">
          Productos e inventario
        </PixelLink>
        <PixelLink icon="view" className="secondary action-tile" href="/productor/pedidos">
          Pedidos
        </PixelLink>
        <PixelLink icon="edit" className="secondary action-tile" href="/productor/mensajes">
          Mensajes
        </PixelLink>
        <PixelLink icon="view" className="secondary action-tile" href="/cotizaciones">
          Cotizaciones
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
          {overview.ratingCount > 0 ? <p>Valoración {overview.ratingAverage}/5</p> : null}
          {overview.approvalStatus === 'pending' && <p>En privado hasta la aprobación.</p>}
          <dl className="stat-grid">
            <div>
              <dt>Productos activos</dt>
              <dd>
                <Link href="/productor/productos" aria-label={`${overview.active} productos activos`}>
                  {overview.active}
                </Link>
              </dd>
            </div>
            <div>
              <dt>Productos agotados</dt>
              <dd>
                <Link href="/productor/productos" aria-label={`${overview.soldOut} productos agotados`}>
                  {overview.soldOut}
                </Link>
              </dd>
            </div>
            <div>
              <dt>Pedidos pendientes</dt>
              <dd>
                <Link href="/productor/pedidos" aria-label={`${overview.pendingOrders} pedidos pendientes`}>
                  {overview.pendingOrders}
                </Link>
              </dd>
            </div>
          </dl>
          {overview.active === 0 && <p>Aún no tienes productos activos.</p>}
        </section>
      )}
    </>
  );
}
