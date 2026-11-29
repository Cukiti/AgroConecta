import { CatalogWorkspace } from '../components/catalog-workspace';
import { catalogApiPath, readProductFilters } from '../lib/catalog-query';
import { apiBase } from '../lib/api-url';

export const metadata = { title: 'Explorar productos · AgroConecta' };

export default async function ProductsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = readProductFilters(await searchParams);
  return (
    <main id="contenido" tabIndex={-1} className="account-main catalog-page">
      <link rel="preload" as="fetch" crossOrigin="use-credentials" href={`${apiBase}/api/v1${catalogApiPath(filters)}`} />
      <CatalogWorkspace initialFilters={filters} />
    </main>
  );
}
