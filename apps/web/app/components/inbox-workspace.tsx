'use client';

import { inboxSchema, type OrderStatus } from '@agroconecta/contracts';
import { PixelButton, PixelLink } from './pixel-controls';
import { ShoppingAccess } from './shopping-access';
import { ScreenLead } from './screen-lead';
import { LIVE_REFRESH_MS, LiveRefresh, useRemote, WorkspaceAccess } from './workspace-access';
import { hasUnreadMessages } from './chat-seen';
import { useClientReady } from './use-client-ready';
import { EmptyState } from './ui';

type Role = 'client' | 'producer';
const routes = {
  client: { api: '/customer/messages', web: '/cuenta/pedidos', parent: '/cuenta' },
  producer: { api: '/producer/messages', web: '/productor/pedidos', parent: '/productor' },
};
const labels: Record<OrderStatus, string> = {
  PENDING: 'Pendiente',
  CONFIRMED: 'Confirmado',
  PREPARING: 'En preparación',
  READY_FOR_PICKUP: 'Listo para retiro',
  SHIPPED: 'Enviado',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
};
const dateFormat = new Intl.DateTimeFormat('es-DO', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Santo_Domingo',
});

export function useUnreadThreads(role: Role | null, identity?: string) {
  const { data } = useRemote(role ? routes[role].api : null, inboxSchema, LIVE_REFRESH_MS, true, identity);
  const ready = useClientReady();
  if (!ready || !data) return 0;
  return new Set(data.data.filter(hasUnreadMessages).map((thread) => thread.counterpartId ?? thread.orderId)).size;
}

export function InboxWorkspace({ role }: { role: Role }) {
  const route = routes[role];
  const { data, error, reload, stale, updatedAt } = useRemote(route.api, inboxSchema, LIVE_REFRESH_MS);
  const ready = useClientReady();
  const fresh = new Set(ready && data ? data.data.filter(hasUnreadMessages).map((thread) => thread.orderId) : []);
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <ShoppingAccess>
        <WorkspaceAccess role={role}>
          <ScreenLead title="Mensajes" />
          <div className="workspace-actions">
            <PixelLink icon="previous" href={route.parent}>
              {role === 'client' ? 'Volver a mi cuenta' : 'Volver al panel'}
            </PixelLink>
            <PixelLink icon="view" href={route.web}>
              Pedidos
            </PixelLink>
            {role === 'client' || stale ? <LiveRefresh label="Actualizar conversaciones" reload={reload} stale={stale} updatedAt={updatedAt} /> :
              <PixelButton icon="refresh" className="secondary" onClick={reload}>Actualizar</PixelButton>}
          </div>
          {error ? (
            <p role="alert">{error}</p>
          ) : !data ? (
            <p role="status">Cargando mensajes…</p>
          ) : data.data.length === 0 ? (
            <EmptyState title="Aún no hay conversaciones">
              <p>El chat aparece con cada pedido.</p>
              {role === 'client' ? (
                <PixelLink icon="catalog" href="/productos">
                  Ver el mercado
                </PixelLink>
              ) : (
                <PixelLink icon="view" href={route.web}>
                  Ver pedidos
                </PixelLink>
              )}
            </EmptyState>
          ) : (
            <div className={role === 'producer' ? 'producer-inbox' : 'catalog-grid'}>
              {data.data.map((thread) => (
                <article className={`account-card order-card ${role === 'producer' ? 'producer-thread-row' : ''}`} key={thread.orderId}>
                  {role === 'producer' && <span className="producer-thread-avatar" aria-hidden="true">
                    {thread.title.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join('').toLocaleUpperCase('es-DO')}
                  </span>}
                  <div className="producer-thread-info">
                  <h2>{thread.title} {fresh.has(thread.orderId) && role === 'producer' && <span className="producer-unread-dot" aria-label="Sin leer" />}</h2>
                  <p>
                    <span className="badge">{labels[thread.status]}</span>
                    {fresh.has(thread.orderId) ? <span className={role === 'producer' ? 'visually-hidden' : 'cue'}>Nuevo</span> : null}
                  </p>
                  {thread.preview ? <p className="thread-preview">{thread.preview}</p> : null}
                  <p>
                    <time dateTime={thread.at}>{dateFormat.format(new Date(thread.at))}</time>
                  </p>
                  <PixelLink
                    icon="view"
                    className="button"
                    href={`${route.parent}/mensajes/${thread.orderId}`}
                    aria-label={`Abrir conversación con ${thread.title}`}
                  >
                    Abrir conversación
                  </PixelLink>
                  </div>
                </article>
              ))}
            </div>
          )}
        </WorkspaceAccess>
      </ShoppingAccess>
    </main>
  );
}
