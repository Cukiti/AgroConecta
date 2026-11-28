'use client';
import { PixelButton, PixelLink } from './pixel-controls';

import { Fragment, useEffect, useState } from 'react';
import { z, type UserRole } from '@agroconecta/contracts';
import { useAuth, apiRequest, ApiError } from './auth-provider';

export const producerStates = {
  pending: 'Pendiente de aprobación',
  approved: 'Aprobado',
  rejected: 'Rechazado',
  suspended: 'Suspendido',
};
export function WorkspaceAccess({ role, children }: { role: UserRole; children: React.ReactNode }) {
  const { session, loading, error, refresh } = useAuth();
  if (loading) return <p role="status">Comprobando sesión…</p>;
  if (!session || session.data.role !== role)
    return (
      <section className="account-card">
        <h1>{!session ? 'Inicia sesión para continuar' : 'Acceso restringido'}</h1>
        <p>
          {error ||
            (!session
              ? 'Entra para publicar, pedir o revisar. Esta pantalla no se abre sin sesión.'
              : ({ client: 'Entra con tu cuenta de cliente.', producer: 'Entra con tu cuenta de productor.', admin: 'Entra con tu cuenta de administración.' }[role]))}
        </p>
        {error && (
          <PixelButton icon="refresh" onClick={() => void refresh()}>
            Comprobar sesión
          </PixelButton>
        )}
        <PixelLink
          icon={session ? 'account' : 'login'}
          href={session ? '/cuenta' : '/iniciar-sesion'}
        >
          {session ? 'Volver a mi cuenta' : 'Iniciar sesión'}
        </PixelLink>
      </section>
    );
  return <Fragment key={session.data.id}>{children}</Fragment>;
}
export const LIVE_REFRESH_MS = 5000;

export function useRemote<T>(
  path: string | null,
  schema: z.ZodType<T>,
  refreshMs?: number,
  keepDataOnError = true,
  identity?: string,
) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    path: string;
    identity?: string;
    data?: T;
    error?: string;
    code?: string;
    available?: string;
  } | null>(null);
  useEffect(() => {
    if (!path) return;
    let active = true;
    apiRequest(path)
      .then((value) => {
        if (!active) return;
        setResult({ path, identity, data: schema.parse(value) });
      })
      .catch((error) => {
        if (!active) return;
        setResult((previous) => {
          if (keepDataOnError && previous?.path === path && previous.identity === identity && previous.data)
            return previous;
          return {
            path,
            identity,
            code: error instanceof ApiError ? error.code : undefined,
            available: error instanceof ApiError ? error.available : undefined,
            error:
              error instanceof ApiError && [401, 403].includes(error.status)
                ? 'Tu sesión o tus permisos han cambiado. Comprueba tu cuenta.'
                : 'No pudimos cargar los datos. Inténtalo de nuevo.',
          };
        });
      });
    return () => {
      active = false;
    };
  }, [path, revision, schema, keepDataOnError, identity]);
  useEffect(() => {
    if (!path || !refreshMs) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') setRevision((value) => value + 1);
    }, refreshMs);
    return () => window.clearInterval(timer);
  }, [path, refreshMs]);
  const current = result?.path === path && result.identity === identity ? result : null;
  return {
    data: current?.data,
    error: current?.data ? undefined : current?.error,
    code: current?.data ? undefined : current?.code,
    available: current?.data ? undefined : current?.available,
    reload: () => setRevision((value) => value + 1),
  };
}
