'use client';
import { formatMoney, pluralize } from './format';

import { useState } from 'react';
import { VerifiedProducer } from './verified-producer';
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
    sales: z.object({ revenue: z.string(), delivered: z.number(), topProducts: z.array(
      z.object({ productId: z.string(), name: z.string(), orders: z.number(), revenue: z.string() })
    ) }),
  }),
});

export function ProducerDashboard() {
  const { session } = useAuth();
  const [period, setPeriod] = useState('month');
  const { data, error, reload } = useRemote('/producer/overview?period=' + period, overviewSchema, LIVE_REFRESH_MS);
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
      <label className="field">Período de ventas
        <select value={period} onChange={e => setPeriod(e.target.value)}>
          <option value="week">Esta semana</option><option value="month">Este mes</option><option value="year">Este año</option>
        </select>
      </label>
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
          <h2>{overview.businessName}{overview.approvalStatus === 'approved' && <>&nbsp;<VerifiedProducer /></>}</h2>
          <p>{producerStates[overview.approvalStatus]}</p>
          {overview.ratingCount > 0 ? <p>★ {overview.ratingAverage}/5</p> : null}
          {overview.approvalStatus === 'pending' && <p>Tu finca aparecerá en el mercado cuando aprueben tu cuenta.</p>}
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
          <h3>Ventas de la demostración</h3>
          <p>{formatMoney(overview.sales.revenue)} en mercancía · {pluralize(overview.sales.delivered, 'pedido entregado', 'pedidos entregados')}</p>
          {overview.sales.topProducts.length > 0 && <>
            <h4>Productos más pedidos</h4>
            <ol>{overview.sales.topProducts.map(item => <li key={item.productId}>
              {item.name} · {pluralize(item.orders, 'pedido')} · {formatMoney(item.revenue)}
            </li>)}</ol>
          </>}
          {overview.active === 0 && <p>Aún no tienes productos activos.</p>}
        </section>
      )}
    </>
  );
}
