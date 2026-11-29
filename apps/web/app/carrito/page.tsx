import { CartWorkspace } from '../components/cart-workspace';
import { ShoppingAccess } from '../components/shopping-access';
import { WorkspaceAccess } from '../components/workspace-access';
import '../purchase.css';

export const metadata = {
  title: 'Mi carrito · AgroConecta',
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <main id="contenido" tabIndex={-1} className="account-main purchase-main">
      <ShoppingAccess>
        <WorkspaceAccess role="client">
          <CartWorkspace />
        </WorkspaceAccess>
      </ShoppingAccess>
    </main>
  );
}
