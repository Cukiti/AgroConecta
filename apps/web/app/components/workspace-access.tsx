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
              : 'Esta sección requiere una cuenta con el rol correspondiente.')}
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
export function useRemote<T>(path: string, schema: z.ZodType<T>) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    data?: T;
    error?: string;
    code?: string;
    available?: string;
  }>({
    key: '',
  });
  const key = `${path}:${revision}`;
  useEffect(() => {
    let active = true;
    apiRequest(path)
      .then((value) => {
        const data = schema.parse(value);
        if (active) setResult({ key, data });
      })
      .catch((error) => {
        if (active)
          setResult({
            key,
            code: error instanceof ApiError ? error.code : undefined,
            available: error instanceof ApiError ? error.available : undefined,
            error:
              error instanceof ApiError && [401, 403].includes(error.status)
                ? 'Tu sesión o tus permisos han cambiado. Comprueba tu cuenta.'
                : 'No pudimos cargar los datos. Inténtalo de nuevo.',
          });
      });
    return () => {
      active = false;
    };
  }, [path, key, schema]);
  return {
    data: result.key === key ? result.data : undefined,
    error: result.key === key ? result.error : undefined,
    code: result.key === key ? result.code : undefined,
    available: result.key === key ? result.available : undefined,
    reload: () => setRevision((n) => n + 1),
  };
}
