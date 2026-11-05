import { ProducerDashboard } from '../components/producer-dashboard';
import { ShoppingAccess } from '../components/shopping-access';
import { WorkspaceAccess } from '../components/workspace-access';

export const metadata = {
  title: 'Panel del productor · AgroConecta',
  robots: { index: false, follow: false },
};

export default function ProducerPage() {
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <ShoppingAccess>
        <WorkspaceAccess role="producer">
          <ProducerDashboard />
        </WorkspaceAccess>
      </ShoppingAccess>
    </main>
  );
}
