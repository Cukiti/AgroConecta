'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { notificationsSchema, type NotificationKind, type z } from '@agroconecta/contracts';
import { apiRequest, useAuth } from './auth-provider';
import { PixelButton } from './pixel-controls';
import { PixelIcon } from './pixel-icon';
import type { PixelName } from './pixel-assets';
import { EmptyState } from './ui';
import { LiveRefresh, useRemote, WorkspaceAccess } from './workspace-access';

const timeZone = 'America/Santo_Domingo';
const dayKey = new Intl.DateTimeFormat('sv-SE', { timeZone });
const dayFormat = new Intl.DateTimeFormat('es-DO', { dateStyle: 'long', timeZone });
const timeFormat = new Intl.DateTimeFormat('es-DO', { timeStyle: 'short', timeZone });
const notificationChanged = 'agroconecta:notifications-changed';
const icons: Record<NotificationKind, PixelName> = {
  producer_pending: 'review', producer_approved: 'approve', producer_rejected: 'reject',
  order_created: 'catalog', payment_approved: 'confirm-state', order_status: 'review', order_received: 'approve',
  message: 'edit', review: 'review', quote_requested: 'view', quote_answered: 'approve',
};
type NotificationPage = z.output<typeof notificationsSchema>;
type Notification = NotificationPage['data'][number];

export function useNotificationBadge(enabled: boolean, identity?: string) {
  const { data, reload } = useRemote(enabled ? '/notifications?pageSize=1' : null, notificationsSchema, 12_000, true, identity);
  useEffect(() => {
    if (!enabled) return;
    window.addEventListener(notificationChanged, reload);
    return () => window.removeEventListener(notificationChanged, reload);
  }, [enabled, reload]);
  return data ? data.meta.unreadEvents ?? data.meta.unread : undefined;
}

function NotificationList() {
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const [failure, setFailure] = useState('');
  const [notice, setNotice] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const [updated, setUpdated] = useState<{ source: NotificationPage; ids: Set<string>; all: boolean }>();
  const { session } = useAuth();
  const { data, error, code, reload, stale, updatedAt } = useRemote(`/notifications?page=${page}`, notificationsSchema, 12_000);
  useEffect(() => {
    const refreshDate = () => setNow(Date.now());
    const timer = window.setInterval(refreshDate, 60_000);
    window.addEventListener('focus', refreshDate);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshDate);
    };
  }, []);
  const changes = updated?.source === data ? updated : undefined;
  const unread = changes?.all ? 0 : Math.max(0, (data?.meta.unread ?? 0) - (changes?.ids.size ?? 0));
  const groups = new Map<string, Notification[]>();
  for (const item of data?.data ?? []) {
    const key = dayKey.format(new Date(item.createdAt));
    const items = groups.get(key) ?? [];
    items.push(item);
    groups.set(key, items);
  }
  const today = dayKey.format(now);
  const yesterday = dayKey.format(now - 86_400_000);

  async function recordRead(csrf: string, id?: string) {
    await apiRequest(id ? `/notifications/${id}/read` : '/notifications/read-all', {}, csrf, 'PATCH');
    reload();
    window.dispatchEvent(new Event(notificationChanged));
  }

  async function mark(id?: string) {
    if (!session || !data || running.current) return;
    running.current = true;
    setBusy(true);
    setFailure('');
    setNotice('');
    try {
      await recordRead(session.meta.csrfToken, id);
      if (id) {
        setUpdated({ source: data, all: changes?.all ?? false, ids: new Set([...(changes?.ids ?? []), id]) });
      } else {
        setUpdated({ source: data, all: true, ids: new Set() });
        setNotice('Todas las notificaciones se marcaron como leídas.');
      }
    } catch {
      setFailure('No pudimos marcar las notificaciones como leídas. Inténtalo de nuevo.');
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="notification-workspace">
      <div className="notification-heading">
        <h1>Notificaciones</h1>
        {data && <div className="workspace-actions">
          {data.data.length > 0 && <PixelButton icon="confirm-state" type="button" variant="secondary" disabled={busy || unread === 0}
            onClick={() => void mark()}>Marcar todas como leídas</PixelButton>}
          <LiveRefresh label="Actualizar notificaciones" disabled={busy} reload={reload} stale={stale} updatedAt={updatedAt} />
        </div>}
      </div>
      {failure && <p className="form-error" role="alert">{failure}</p>}
      {notice && <p role="status">{notice}</p>}
      {code === 'NOT_FOUND' ? <p>Las notificaciones no están disponibles en este momento.</p> : error ? (
        <p role="alert">{error} <PixelButton icon="refresh" onClick={reload}>Reintentar</PixelButton></p>
      ) : !data ? <p role="status">Cargando notificaciones…</p>
        : !data.data.length ? <EmptyState title="Aún no tienes notificaciones" />
        : [...groups].map(([day, items]) => <section className="notification-group" key={day}>
          <h2>{day === today ? 'Hoy' : day === yesterday ? 'Ayer' : dayFormat.format(new Date(items[0].createdAt))}</h2>
          <ul>
            {items.map((item) => {
              const isUnread = !item.readAt && !changes?.all && !changes?.ids.has(item.id);
              return <li key={item.id} data-unread={isUnread || undefined}>
                <Link href={item.href} prefetch={false} className="notification-row" onNavigate={() => {
                  if (isUnread && session) void recordRead(session.meta.csrfToken, item.id).catch(() => {});
                }}>
                  <span className="notification-icon"><PixelIcon name={icons[item.kind]} /></span>
                  <div>
                    <h3>{item.title}</h3>
                    {item.detail && <p>{item.detail}</p>}
                    <time dateTime={item.createdAt}>{timeFormat.format(new Date(item.createdAt))}</time>
                    <span className="visually-hidden"> {isUnread ? 'Sin leer' : 'Leída'}</span>
                  </div>
                  {isUnread && <span className="notification-dot" aria-hidden="true" />}
                </Link>
                {isUnread && <PixelButton icon="confirm-state" type="button" variant="ghost" size="sm" className="notification-mark"
                  title="Marcar como leída" disabled={busy} onClick={(event) => {
                    if (event.currentTarget === document.activeElement) event.currentTarget.parentElement?.querySelector('a')?.focus();
                    void mark(item.id);
                  }}>
                  <span className="visually-hidden">Marcar como leída</span>
                </PixelButton>}
              </li>;
            })}
          </ul>
        </section>)}
      {data && data.meta.totalPages > 1 && (
        <nav className="workspace-actions" aria-label="Paginación">
          <PixelButton icon="previous" disabled={page === 1} onClick={() => setPage(page - 1)}>Anterior</PixelButton>
          <span>Página {page} de {data.meta.totalPages}</span>
          <PixelButton icon="next" disabled={page >= data.meta.totalPages} onClick={() => setPage(page + 1)}>Siguiente</PixelButton>
        </nav>
      )}
    </section>
  );
}

export function NotificationsWorkspace() {
  const { session } = useAuth();
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <WorkspaceAccess role={session?.data.role ?? 'client'}><NotificationList /></WorkspaceAccess>
    </main>
  );
}
