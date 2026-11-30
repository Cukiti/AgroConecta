'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { authResponseSchema, z, type AuthResponse } from '@agroconecta/contracts';
import { apiBase } from '../lib/api-url';

export { apiBase };
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    public fieldErrors?: Record<string, string[]>,
    public available?: string,
  ) {
    super(code);
  }
}
export class NetworkError extends Error {
  constructor(public unsent: boolean, options?: ErrorOptions) {
    super('No se pudo conectar con AgroConecta.', options);
  }
}
export async function apiRequest(
  path: string,
  body?: unknown,
  csrfToken?: string,
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'POST',
  signal?: AbortSignal,
) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new NetworkError(true);
  let response: Response;
  try {
    response = await fetch(`${apiBase}/api/v1${path}`, {
      method: body === undefined ? 'GET' : method,
      credentials: 'include',
      cache: 'no-store',
      signal,
      headers: body === undefined ? {} : {
        'Content-Type': 'application/json',
        ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (cause) {
    if (signal?.aborted) throw cause;
    throw new NetworkError(false, { cause });
  }
  if (response.status === 204) return null;
  const result = await response.json().catch((error) => {
    if (signal?.aborted) throw error;
    if (response.ok) throw new NetworkError(false, { cause: error });
    return {};
  });
  if (!response.ok)
    throw new ApiError(
      response.status,
      result.error?.code ?? 'INTERNAL_ERROR',
      result.error?.fieldErrors,
      typeof result.error?.available === 'string' ? result.error.available : undefined,
    );
  return result;
}
interface AuthState {
  session: AuthResponse | null;
  loading: boolean;
  isGuest: boolean;
  error: string;
  verificationFailed: boolean;
  refresh: () => Promise<void>;
  accept: (session: unknown) => void;
  logout: () => Promise<void>;
}
const authIssues = {
  unverified: 'No pudimos comprobar tu sesión. Inténtalo de nuevo.',
  expired: 'Tu sesión venció. Inicia sesión de nuevo.',
};
const AuthContext = createContext<AuthState | null>(null);
const sessionResponseSchema = z.object({ session: authResponseSchema.nullable() });
async function readSession(signal = AbortSignal.timeout(25_000)) {
  return sessionResponseSchema.parse(await apiRequest('/auth/session', undefined, undefined, 'POST', signal)).session;
}
export const useAuth = () => {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider requerido');
  return value;
};
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [issue, setIssue] = useState<keyof typeof authIssues | null>(null);
  const version = useRef(0);
  const lastActivity = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++version.current;
    try {
      const result = await readSession();
      if (current === version.current) {
        setSession(result);
        setIssue(null);
      }
    } catch {
      if (current === version.current) setIssue('unverified');
    } finally {
      if (current === version.current) setLoading(false);
    }
  }, []);
  const accept = useCallback((value: unknown) => {
    version.current++;
    setSession(authResponseSchema.parse(value));
    setIssue(null);
    setLoading(false);
    lastActivity.current = Date.now();
  }, []);
  const logout = useCallback(async () => {
    const csrfToken = (await readSession())?.meta.csrfToken;
    await apiRequest('/auth/logout', {}, csrfToken);
    version.current++;
    setSession(null);
    setIssue(null);
  }, []);
  useEffect(() => {
    let active = true;
    const current = ++version.current;
    const controller = new AbortController();
    readSession(AbortSignal.any([controller.signal, AbortSignal.timeout(25_000)]))
      .then((value) => {
        if (active && current === version.current) {
          setSession(value);
          setIssue(null);
        }
      })
      .catch(() => {
        if (active && current === version.current) {
          setIssue('unverified');
        }
      })
      .finally(() => {
        if (active && current === version.current) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);
  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(
      () => {
        version.current++;
        setSession(null);
        setIssue('expired');
      },
      Math.max(0, new Date(session.meta.session.idleExpiresAt).getTime() - Date.now()),
    );
    const activity = (event: Event) => {
      if (!event.isTrusted || Date.now() - lastActivity.current < 60_000) return;
      lastActivity.current = Date.now();
      void apiRequest('/auth/session/activity', {}, session.meta.csrfToken)
        .then(refresh)
        .catch((failure) => {
          if (failure instanceof ApiError && failure.status === 401) {
            version.current++;
            setSession(null);
            setIssue('expired');
          } else if (failure instanceof ApiError && failure.status === 403) void refresh();
        });
    };
    const check = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('pointerdown', activity);
    document.addEventListener('keydown', activity);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('pointerdown', activity);
      document.removeEventListener('keydown', activity);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
    };
  }, [session, refresh]);
  return (
    <AuthContext.Provider
      value={{
        session,
        loading,
        isGuest: !loading && !session && issue !== 'unverified',
        error: issue ? authIssues[issue] : '',
        verificationFailed: issue === 'unverified',
        refresh,
        accept,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
