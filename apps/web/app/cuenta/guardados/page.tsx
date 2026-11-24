import { SavedProducts } from '../../components/public-catalog';
import { ShoppingAccess } from '../../components/shopping-access';
import { WorkspaceAccess } from '../../components/workspace-access';

export const metadata = {
  title: 'Guardados · AgroConecta',
  robots: { index: false, follow: false },
};

export default function SavedPage() {
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <ShoppingAccess>
        <WorkspaceAccess role="client">
          <SavedProducts />
        </WorkspaceAccess>
      </ShoppingAccess>
    </main>
  );
}
