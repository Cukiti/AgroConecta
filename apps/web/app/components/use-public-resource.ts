'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { z } from '@agroconecta/contracts';
import { apiBase, ApiError } from './auth-provider';
import { createPublicPoller, type PublicSnapshot } from '../lib/public-poller';

export function usePublicResource<T>(path: string, schema: z.ZodType<T>) {
  const [value, setValue] = useState<{ path: string; snapshot: PublicSnapshot<T> }>();
  const current = useRef<ReturnType<typeof createPublicPoller<T>> | null>(null);
  useEffect(() => {
    const poller = createPublicPoller<T>({
      visible: () => document.visibilityState === 'visible',
      online: () => navigator.onLine,
      initialTimeoutMs: 25_000,
      notFound: (error) => error instanceof ApiError && error.status === 404,
      load: async (signal) => {
        const response = await fetch(`${apiBase}/api/v1${path}`, {
          cache: 'no-store',
          credentials: 'omit',
          signal,
        });
        if (!response.ok) throw new ApiError(response.status, 'PUBLIC_REQUEST_FAILED');
        return schema.parse(await response.json());
      },
      publish: (snapshot) => setValue({ path, snapshot }),
    });
    current.current = poller;
    const refresh = () => poller.refresh();
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);
    window.addEventListener('offline', refresh);
    window.addEventListener('focus', refresh);
    queueMicrotask(() => poller.start());
    return () => {
      poller.stop();
      if (current.current === poller) current.current = null;
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('online', refresh);
      window.removeEventListener('offline', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [path, schema]);
  const reload = useCallback(() => current.current?.refresh(), []);
  const snapshot: PublicSnapshot<T> = value?.path === path ? value.snapshot : { status: 'pending' };
  return { ...snapshot, reload };
}
