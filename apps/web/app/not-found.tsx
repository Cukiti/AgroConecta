import { PixelLink } from './components/pixel-controls';
import { EmptyState } from './components/ui';

export default function NotFoundPage() {
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <h1>No encontramos esta página</h1>
      <EmptyState title="Revisa la dirección o vuelve al mercado." action={
        <PixelLink href="/productos" icon="catalog" variant="primary">Ver el mercado</PixelLink>
      } />
    </main>
  );
}
