'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { notificationsSchema } from '@agroconecta/contracts';
import { apiRequest, useAuth } from './auth-provider';
import { PixelButton, PixelLink } from './pixel-controls';
import { useRemote, WorkspaceAccess } from './workspace-access';

const dateFormat = new Intl.DateTimeFormat('es-DO', { dateStyle: 'medium', timeStyle: 'short' });

export function NotificationLink() {
  const { data } = useRemote('/notifications?pageSize=1', notificationsSchema, 12_000);
  const unread = data?.meta.unreadEvents ?? data?.meta.unread ?? 0;
  return (
    <PixelLink icon="view" href="/notificaciones">
      Notificaciones {unread > 0 && <span className="cue">{unread}</span>}
    </PixelLink>
  );
}

function NotificationList() {
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState('');
  const [failure, setFailure] = useState('');
  const { session } = useAuth();
  const router = useRouter();
  const { data, error, reload } = useRemote(
    `/notifications?page=${page}`,
    notificationsSchema,
    12_000,
  );

  async function read(id: string, href?: string) {
    if (!session || busy) return;
    setBusy(id);
    setFailure('');
    try {
      await apiRequest(`/notifications/${id}/read`, {}, session.meta.csrfToken, 'PATCH');
      reload();
      if (href) router.push(href);
    } catch {
      setFailure('No pudimos marcar la notificación como leída. Inténtalo de nuevo.');
      if (href) router.push(href);
    } finally {
      setBusy('');
    }
  }

  return (
    <section className="account-card">
      <h1>Notificaciones</h1>
      {failure && <p role="alert">{failure}</p>}
      {error ? (
        <p role="alert">
          {error}{' '}
          <PixelButton icon="refresh" onClick={reload}>
            Reintentar
          </PixelButton>
        </p>
      ) : !data ? (
        <p role="status">Cargando notificaciones…</p>
      ) : !data.data.length ? (
        <p>Aún no tienes notificaciones.</p>
      ) : (
        <>
          <ul className="workspace-list">
            {data.data.map((item) => (
              <li key={item.id}>
                <h2>{item.title}</h2>
                <p>
                  <time dateTime={item.createdAt}>
                    {dateFormat.format(new Date(item.createdAt))}
                  </time>
                  {' · '}
                  {item.readAt ? 'Leída' : 'Sin leer'}
                </p>
                {item.detail && <p>{item.detail}</p>}
                <div className="workspace-actions">
                  {item.readAt ? (
                    <PixelLink icon="view" href={item.href}>
                      Abrir
                    </PixelLink>
                  ) : (
                    <>
                      <PixelButton
                        icon="view"
                        disabled={!!busy}
                        onClick={() => void read(item.id, item.href)}
                      >
                        Abrir
                      </PixelButton>
                      <PixelButton
                        icon="confirm-state"
                        disabled={!!busy}
                        onClick={() => void read(item.id)}
                      >
                        Marcar como leída
                      </PixelButton>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {data.meta.totalPages > 1 && (
            <nav className="workspace-actions" aria-label="Paginación">
              <PixelButton icon="previous" disabled={page === 1} onClick={() => setPage(page - 1)}>
                Anterior
              </PixelButton>
              <span>
                Página {page} de {data.meta.totalPages}
              </span>
              <PixelButton
                icon="next"
                disabled={page >= data.meta.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Siguiente
              </PixelButton>
            </nav>
          )}
        </>
      )}
    </section>
  );
}

export function NotificationsWorkspace() {
  const { session } = useAuth();
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <WorkspaceAccess role={session?.data.role === 'producer' ? 'producer' : 'client'}>
        <NotificationList />
      </WorkspaceAccess>
    </main>
  );
}
