import { ProductSearch } from '../components/public-catalog';
import { ShoppingAccess } from '../components/shopping-access';

export const metadata = { title: 'Explorar productos · AgroConecta' };

export default function ProductsPage() {
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <ShoppingAccess>
        <ProductSearch />
      </ShoppingAccess>
    </main>
  );
}
