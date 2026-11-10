'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { authResponseSchema, type AuthResponse } from '@agroconecta/contracts';

export const apiBase = (process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:3001').replace(
  /\/$/,
  '',
);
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
export async function apiRequest(
  path: string,
  body?: unknown,
  csrfToken?: string,
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'POST',
) {
  const response = await fetch(`${apiBase}/api/v1${path}`, {
    method: body === undefined ? 'GET' : method,
    credentials: 'include',
    cache: 'no-store',
    headers:
      body === undefined
        ? {}
        : {
            'Content-Type': 'application/json',
            ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
          },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (response.status === 204) return null;
  const result = await response.json();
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
      const result = authResponseSchema.parse(await apiRequest('/auth/me'));
      if (current === version.current) {
        setSession(result);
        setIssue(null);
      }
    } catch (failure) {
      if (current === version.current) {
        if (failure instanceof ApiError && failure.status === 401) {
          setSession(null);
          setIssue(null);
        } else setIssue('unverified');
      }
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
    let csrfToken: string | undefined;
    try {
      csrfToken = authResponseSchema.parse(await apiRequest('/auth/me')).meta.csrfToken;
    } catch (failure) {
      if (!(failure instanceof ApiError) || failure.status !== 401) throw failure;
    }
    await apiRequest('/auth/logout', {}, csrfToken);
    version.current++;
    setSession(null);
    setIssue(null);
  }, []);
  useEffect(() => {
    let active = true;
    const current = ++version.current;
    apiRequest('/auth/me')
      .then((value) => {
        if (active && current === version.current) {
          setSession(authResponseSchema.parse(value));
          setIssue(null);
        }
      })
      .catch((failure) => {
        if (active && current === version.current) {
          if (failure instanceof ApiError && failure.status === 401) {
            setSession(null);
            setIssue(null);
          } else setIssue('unverified');
        }
      })
      .finally(() => {
        if (active && current === version.current) setLoading(false);
      });
    return () => {
      active = false;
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
