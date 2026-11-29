'use client';

import { useState } from 'react';
import Link from 'next/link';
import { approvalStatusSchema, z, type SalesPeriod } from '@agroconecta/contracts';
import { useAuth } from './auth-provider';
import { CatalogPhoto } from './catalog-photo';
import { formatMoney, pluralize } from './format';
import { PixelButton, PixelLink } from './pixel-controls';
import { PixelIcon } from './pixel-icon';
import { ScreenLead } from './screen-lead';
import { useShopping } from './shopping-access';
import { VerifiedProducer } from './verified-producer';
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
    lowStock: z.array(z.object({ id: z.uuid(), name: z.string(), stock: z.string() })),
    sales: z.object({
      revenue: z.string(), delivered: z.number(),
      series: z.array(z.object({ date: z.iso.date(), revenue: z.string() })),
      topProducts: z.array(z.object({
        productId: z.uuid(), name: z.string(), orders: z.number(), revenue: z.string(), photo: z.string().nullable(),
      })),
    }),
  }),
});
const fullDate = new Intl.DateTimeFormat('es-DO', { month: 'short', day: 'numeric', timeZone: 'America/Santo_Domingo' });
const monthLabel = new Intl.DateTimeFormat('es-DO', { month: 'short', timeZone: 'America/Santo_Domingo' });
const weekday = new Intl.DateTimeFormat('es-DO', { weekday: 'short', timeZone: 'America/Santo_Domingo' });

function SalesChart({ sales, period }: { sales: z.output<typeof overviewSchema>['data']['sales']; period: SalesPeriod }) {
  const max = Math.max(1, ...sales.series.map(({ revenue }) => Number(revenue)));
  return (
    <>
      <ol className="producer-sales-chart" aria-label="Ventas del período por fecha" data-period={period}>
        {sales.series.map(({ date, revenue }, i) => {
          const when = new Date(date + 'T12:00:00Z');
          const label = period === 'year' ? monthLabel.format(when).slice(0, 3)
            : period === 'week' ? weekday.format(when).slice(0, 3) : String(when.getUTCDate());
          const show = period !== 'month' || i === 0 || i % 7 === 0;
          return (
            <li key={date} title={fullDate.format(when) + ' · ' + formatMoney(revenue)}>
              <span className="visually-hidden">{fullDate.format(when)} · {formatMoney(revenue)}</span>
              <div className="producer-sales-track" aria-hidden="true">
                <span style={{ height: Math.max(2, Number(revenue) / max * 100) + '%' }} />
              </div>
              <span aria-hidden="true" className="producer-sales-tick">{show ? label : ''}</span>
            </li>
          );
        })}
      </ol>
      {sales.delivered === 0 && <p>Aún no hay ventas en este período.</p>}
    </>
  );
}

export function ProducerDashboard() {
  const { session } = useAuth();
  const [period, setPeriod] = useState<SalesPeriod>('month');
  const shopping = useShopping().data?.data.enabled === true;
  const { data, error, reload } = useRemote('/producer/overview?period=' + period, overviewSchema, LIVE_REFRESH_MS);
  const overview = data?.data;
  const status = session?.data.producerStatus;
  const canAdd = status === 'pending' || status === 'approved';
  return (
    <>
      <ScreenLead title="Panel del productor" lead="Organiza el inventario y atiende tus pedidos.">
        {canAdd && <PixelLink icon="add-product" variant="primary" href="/productor/productos/nuevo">Publicar producto</PixelLink>}
      </ScreenLead>
      {status && !canAdd && <p className="notice" role="status">
        El estado de tu cuenta es {producerStates[status]}. Puedes consultar el inventario.
      </p>}
      {error ? <p role="alert">{error} <PixelButton icon="refresh" onClick={reload}>Reintentar</PixelButton></p>
        : !overview ? <p role="status">Cargando resumen…</p> : (
        <>
          <header className="producer-dashboard-intro">
            <div>
              <h2>{overview.businessName} {overview.approvalStatus === 'approved' && <VerifiedProducer />}</h2>
              <p>{producerStates[overview.approvalStatus]}
              {overview.ratingCount > 0 && <> · ★ {overview.ratingAverage}/5</>}</p>
            </div>
            {shopping && <span className="purchase-demo">Modo demostración</span>}
          </header>
          {overview.approvalStatus === 'pending' && <p className="notice">Tu finca aparecerá en el mercado cuando aprueben tu cuenta.</p>}
          <dl className="producer-kpis">
            <div><dt>Productos activos</dt><dd><Link href="/productor/productos" aria-label={pluralize(overview.active, 'producto activo', 'productos activos')}>{overview.active}</Link></dd></div>
            <div><dt>Productos agotados</dt><dd><Link href="/productor/productos" aria-label={pluralize(overview.soldOut, 'producto agotado', 'productos agotados')}>{overview.soldOut}</Link></dd></div>
            <div><dt>Pedidos pendientes</dt><dd><Link href="/productor/pedidos" aria-label={pluralize(overview.pendingOrders, 'pedido pendiente', 'pedidos pendientes')}>{overview.pendingOrders}</Link></dd></div>
            <div><dt>Ventas del período</dt><dd>{formatMoney(overview.sales.revenue)}</dd></div>
          </dl>
        </>
      )}
      <section className="producer-panel producer-sales">
        <header>
          <h2>Ventas</h2>
          <label className="field">Período de ventas
            <select value={period} onChange={(event) => setPeriod(event.target.value as SalesPeriod)}>
              <option value="week">Esta semana</option>
              <option value="month">Este mes</option>
              <option value="year">Este año</option>
            </select>
          </label>
        </header>
        {overview && <>
          <SalesChart sales={overview.sales} period={period} />
          <p>{formatMoney(overview.sales.revenue)} en mercancía · {pluralize(overview.sales.delivered, 'pedido entregado', 'pedidos entregados')}</p>
        </>}
      </section>
      {overview && <div className="producer-dashboard-grid">
        <section className="producer-panel">
          <h2>Productos más pedidos</h2>
          {overview.sales.topProducts.length ? <ol className="producer-top-products">{overview.sales.topProducts.map((item) => (
            <li key={item.productId}>
              <div className="producer-thumb"><CatalogPhoto path={item.photo ?? undefined} fallback={<PixelIcon name="catalog" />} /></div>
              <div><strong>{item.name}</strong><p>{pluralize(item.orders, 'pedido')} · {formatMoney(item.revenue)}</p></div>
            </li>
          ))}</ol> : <p>Aparecerán aquí cuando entregues pedidos.</p>}
        </section>
        <section className="producer-panel">
          <h2>Requiere atención</h2>
          {overview.pendingOrders ? <PixelLink icon="review" href="/productor/pedidos">
            {pluralize(overview.pendingOrders, 'pedido por confirmar', 'pedidos por confirmar')}
          </PixelLink> : null}
          {overview.lowStock.length > 0 && <ul>{overview.lowStock.map(({ id, name, stock }) => (
            <li key={id}><Link href={'/productor/productos/' + id + '/editar'}>{name}</Link> · {stock} disponibles</li>
          ))}</ul>}
          {!overview.pendingOrders && !overview.lowStock.length && <p>Estás al día.</p>}
        </section>
      </div>}
    </>
  );
}
