'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { inboxSchema, type OrderStatus } from '@agroconecta/contracts';
import { PixelButton, PixelLink } from './pixel-controls';
import { ShoppingAccess } from './shopping-access';
import { ScreenLead } from './screen-lead';
import { LIVE_REFRESH_MS, useRemote, WorkspaceAccess } from './workspace-access';
import { isFresh, subscribeSeen, seenSnapshot } from './chat-seen';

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
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
};
const dateFormat = new Intl.DateTimeFormat('es-DO', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Santo_Domingo',
});

function freshThreads(
  role: Role,
  threads: { orderId: string; from: 'client' | 'producer' | null; at: string; preview: string | null }[],
  revision: number,
) {
  return revision < 0 ? [] : threads.filter((thread) => isFresh(role, thread));
}

export function MessageCue({ role }: { role: Role }) {
  const { data } = useRemote(routes[role].api, inboxSchema, LIVE_REFRESH_MS);
  const seen = useSyncExternalStore(subscribeSeen, seenSnapshot, () => 0);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready || !data) return null;
  const count = freshThreads(role, data.data, seen).length;
  if (!count) return null;
  return <span className="cue">{count}</span>;
}

export function InboxWorkspace({ role }: { role: Role }) {
  const route = routes[role];
  const { data, error, reload } = useRemote(route.api, inboxSchema, LIVE_REFRESH_MS);
  const seen = useSyncExternalStore(subscribeSeen, seenSnapshot, () => 0);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const fresh = new Set(
    ready && data ? freshThreads(role, data.data, seen).map((thread) => thread.orderId) : [],
  );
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
            <PixelButton icon="refresh" className="secondary" onClick={reload}>
              Actualizar
            </PixelButton>
          </div>
          {error ? (
            <p role="alert">{error}</p>
          ) : !data ? (
            <p role="status">Cargando mensajes…</p>
          ) : data.data.length === 0 ? (
            <p role="status">
              El chat aparece con cada pedido.{' '}
              {role === 'client' ? (
                <PixelLink icon="catalog" href="/productos">
                  Ver el mercado
                </PixelLink>
              ) : (
                <PixelLink icon="view" href={route.web}>
                  Ver pedidos
                </PixelLink>
              )}
            </p>
          ) : (
            <div className="catalog-grid">
              {data.data.map((thread) => (
                <article className="account-card order-card" key={thread.orderId}>
                  <h2>{thread.title}</h2>
                  <p>
                    <span className="badge">{labels[thread.status]}</span>
                    {fresh.has(thread.orderId) ? <span className="cue">Nuevo</span> : null}
                  </p>
                  {thread.preview ? <p className="thread-preview">{thread.preview}</p> : null}
                  <p>
                    <time dateTime={thread.at}>{dateFormat.format(new Date(thread.at))}</time>
                  </p>
                  <PixelLink
                    icon="view"
                    className="button"
                    href={`${route.web}/${thread.orderId}`}
                    aria-label={`Ver pedido de ${thread.title}`}
                  >
                    Ver pedido
                  </PixelLink>
                </article>
              ))}
            </div>
          )}
        </WorkspaceAccess>
      </ShoppingAccess>
    </main>
  );
}
