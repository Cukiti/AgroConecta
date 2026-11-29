import { SavedProducts } from '../../components/public-catalog';
import { ShoppingAccess } from '../../components/shopping-access';
import { WorkspaceAccess } from '../../components/workspace-access';
import { savedLogin } from '../../lib/saved-intent';

export const metadata = {
  title: 'Guardados · AgroConecta',
  robots: { index: false, follow: false },
};

export default async function SavedPage({ searchParams }: { searchParams: Promise<{ aviso?: string | string[] }> }) {
  const { aviso } = await searchParams;
  return (
    <main id="contenido" tabIndex={-1} className="account-main client-saved">
      <WorkspaceAccess role="client" loginHref={savedLogin()}>
        <ShoppingAccess><SavedProducts saveFailed={aviso === 'no-guardado'} /></ShoppingAccess>
      </WorkspaceAccess>
    </main>
  );
}
