'use client';
import { PixelButton, PixelLink } from './pixel-controls';

import { Fragment, useCallback, useEffect, useState } from 'react';
import { z, type UserRole } from '@agroconecta/contracts';
import { useAuth, apiRequest, ApiError } from './auth-provider';
import { ScreenSkeleton } from './route-loading';

export const producerStates = {
  pending: 'Pendiente de aprobación',
  approved: 'Aprobado',
  rejected: 'Rechazado',
  suspended: 'Suspendido',
};
export function WorkspaceAccess({ role, loginHref = '/iniciar-sesion', children }: { role: UserRole; loginHref?: string; children: React.ReactNode }) {
  const { session, loading, error, refresh } = useAuth();
  if (loading) return <ScreenSkeleton label="Comprobando sesión…" kind="list" />;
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
          href={session ? '/cuenta' : loginHref}
        >
          {session ? 'Volver a mi cuenta' : 'Iniciar sesión'}
        </PixelLink>
      </section>
    );
  return <Fragment key={session.data.id}>{children}</Fragment>;
}
export const LIVE_REFRESH_MS = 5000;

const dateTimeLabel = new Intl.DateTimeFormat('es-DO', { dateStyle: 'short', timeStyle: 'short' });
export function LastUpdated({ value }: { value?: number }) {
  if (value === undefined) return null;
  return <span> Última actualización: <time dateTime={new Date(value).toISOString()}>{dateTimeLabel.format(value)}</time>.</span>;
}

export function LiveRefresh({ label, reload, disabled, stale, updatedAt }: {
  label: string;
  reload: () => void;
  disabled?: boolean;
  stale?: boolean;
  updatedAt?: number;
}) {
  return <div className="live-refresh">
    <span role={stale ? 'status' : undefined}>
      {stale ? <>No pudimos actualizar.<LastUpdated value={updatedAt} /></> : 'Actualización automática'}
    </span>
    <PixelButton type="button" icon="refresh" variant="ghost" size="sm" disabled={disabled} title={label} onClick={reload}>
      {stale ? 'Reintentar' : <span className="visually-hidden">{label}</span>}
    </PixelButton>
  </div>;
}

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
    updatedAt?: number;
    stale?: boolean;
    error?: string;
    code?: string;
    available?: string;
  } | null>(null);
  useEffect(() => {
    if (!path) return;
    let active = true;
    let timer: number | undefined;
    let controller: AbortController | undefined;
    const schedule = () => {
      if (!active || !refreshMs) return;
      timer = window.setTimeout(() => {
        if (document.visibilityState === 'visible') void run(path);
        else schedule();
      }, refreshMs);
    };
    async function run(requestPath: string) {
      controller = new AbortController();
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(25_000)]);
      try {
        const value = await apiRequest(requestPath, undefined, undefined, 'POST', signal);
        if (!active) return;
        setResult({ path: requestPath, identity, data: schema.parse(value), updatedAt: Date.now() });
      } catch (error) {
        if (!active) return;
        setResult((previous) => {
          if (keepDataOnError && previous?.path === requestPath && previous.identity === identity && previous.data)
            return previous.stale ? previous : { ...previous, stale: true };
          return {
            path: requestPath,
            identity,
            code: error instanceof ApiError ? error.code : undefined,
            available: error instanceof ApiError ? error.available : undefined,
            error:
              error instanceof ApiError && [401, 403].includes(error.status)
                ? 'Tu sesión o tus permisos han cambiado. Comprueba tu cuenta.'
                : 'No pudimos cargar los datos. Inténtalo de nuevo.',
          };
        });
      } finally {
        schedule();
      }
    }
    void run(path);
    return () => {
      active = false;
      window.clearTimeout(timer);
      controller?.abort();
    };
  }, [path, revision, schema, keepDataOnError, identity, refreshMs]);
  const current = result?.path === path && result.identity === identity ? result : null;
  const reload = useCallback(() => {
    setResult((previous) => previous?.error ? null : previous);
    setRevision((value) => value + 1);
  }, []);
  return {
    data: current?.data,
    error: current?.data ? undefined : current?.error,
    code: current?.data ? undefined : current?.code,
    available: current?.data ? undefined : current?.available,
    stale: current?.stale,
    updatedAt: current?.updatedAt,
    reload,
  };
}
