import { ProductSearch } from '../components/public-catalog';
import { ShoppingAccess } from '../components/shopping-access';
import { readProductFilters } from '../lib/catalog-query';

export const metadata = { title: 'Explorar productos · AgroConecta' };

export default async function ProductsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = readProductFilters(await searchParams);
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <ShoppingAccess>
        <ProductSearch initialFilters={filters} />
      </ShoppingAccess>
    </main>
  );
}
