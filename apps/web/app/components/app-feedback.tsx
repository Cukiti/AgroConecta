'use client';

import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from './auth-provider';
import { PixelButton } from './pixel-controls';
import { Toast } from './ui';

type Notice = {
  message: string;
  tone: 'success' | 'danger' | 'info';
  retry?: () => void;
};

const FeedbackContext = createContext<(notice: Notice) => void>(() => {});
export const useFeedback = () => useContext(FeedbackContext);

function subscribeToConnection(change: () => void) {
  window.addEventListener('online', change);
  window.addEventListener('offline', change);
  return () => {
    window.removeEventListener('online', change);
    window.removeEventListener('offline', change);
  };
}

export function AppFeedback({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { session, loading, verificationFailed, refresh } = useAuth();
  const online = useSyncExternalStore(subscribeToConnection, () => navigator.onLine, () => true);
  const scope = `${pathname}:${session?.data.id ?? 'visitor'}`;
  const [notice, setNotice] = useState<(Notice & { scope: string }) | null>(null);
  const scopedNotice = notice?.retry && notice.scope !== scope ? null : notice;
  if (scopedNotice !== notice) setNotice(null);
  const show = useCallback((next: Notice) => setNotice({ ...next, scope }), [scope]);
  useEffect(() => {
    if (!notice || notice.tone === 'danger') return;
    const timeout = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [notice]);
  return (
    <FeedbackContext.Provider value={show}>
      {children}
      <div className="app-feedback" role="region" aria-label="Avisos de AgroConecta">
        {loading && online && <WakeNotice />}
        <p className="app-connection" role="status">{online ? '' : 'Sin conexión. Puedes seguir viendo lo que ya cargó.'}</p>
        {verificationFailed && online && !scopedNotice && (
          <div className="app-feedback-actions">
            <p role="status">No pudimos conectar con AgroConecta.</p>
            <PixelButton type="button" icon="refresh" variant="secondary" onClick={() => void refresh()}>Reintentar conexión</PixelButton>
          </div>
        )}
        <Toast message={scopedNotice?.message ?? ''} tone={scopedNotice?.tone ?? 'info'} />
        {scopedNotice && (scopedNotice.retry || scopedNotice.tone === 'danger') && (
          <div className="app-feedback-actions">
            {scopedNotice.retry && <PixelButton type="button" icon="refresh" variant="secondary" onClick={() => {
              setNotice(null);
              scopedNotice.retry?.();
            }}>Reintentar</PixelButton>}
            <PixelButton type="button" icon="hide" variant="ghost" onClick={() => setNotice(null)}>Cerrar aviso</PixelButton>
          </div>
        )}
      </div>
    </FeedbackContext.Provider>
  );
}

export function WakeNotice() {
  return (
    <p className="server-wake notice" role="status">
      <span className="server-wake-tree" aria-hidden="true" />
      Despertando el servidor…
    </p>
  );
}
