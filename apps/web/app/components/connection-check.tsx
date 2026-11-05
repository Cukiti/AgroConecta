'use client';
import { PixelButton } from './pixel-controls';

import { useState } from 'react';
import { apiBase } from './auth-provider';
export function ConnectionCheck() {
  const [status, setStatus] = useState('Sin comprobar');
  const [loading, setLoading] = useState(false);
  async function checkConnection() {
    setLoading(true);
    try {
      const response = await fetch(`${apiBase}/health`, { cache: 'no-store' });
      if (!response.ok) throw new Error(`API: HTTP ${response.status}`);
      const result = await response.json();
      setStatus(
        `API: ${result.status} · ${result.provider === 'firestore' ? 'Firestore' : 'PostgreSQL'}: ${result.database}`,
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'No se pudo conectar');
    } finally {
      setLoading(false);
    }
  }
  return (
    <details className="connection-check">
      <summary>Conexión del entorno</summary>
      <PixelButton
        icon="connection"
        pixelState={loading ? 'pending' : 'idle'}
        className="secondary small"
        onClick={checkConnection}
        disabled={loading}
      >
        {loading ? 'Comprobando…' : 'Comprobar conexión'}
      </PixelButton>
      <p role="status" aria-live="polite">
        {status}
      </p>
    </details>
  );
}
