'use client';

import { PixelButton, PixelLink } from './components/pixel-controls';
import { EmptyState } from './components/ui';

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <h1>No pudimos cargar esta página</h1>
      <EmptyState title="Comprueba tu conexión e inténtalo otra vez." action={
        <div className="workspace-actions">
          <PixelButton type="button" icon="refresh" variant="secondary" onClick={retry}>Reintentar</PixelButton>
          <PixelLink href="/" icon="previous">Volver al inicio</PixelLink>
        </div>
      } />
    </main>
  );
}
