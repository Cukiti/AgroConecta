import { notFound } from 'next/navigation';
import { uuidSchema } from '@agroconecta/contracts';
import { CheckoutWorkspace } from '../../components/checkout-workspace';
import { ShoppingAccess } from '../../components/shopping-access';
import { WorkspaceAccess } from '../../components/workspace-access';

export const metadata = {
  title: 'Confirmar compra · AgroConecta',
  robots: { index: false, follow: false },
};

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ producerId: string }>;
}) {
  const id = uuidSchema.safeParse((await params).producerId);
  if (!id.success) notFound();
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <ShoppingAccess>
        <WorkspaceAccess role="client">
          <CheckoutWorkspace key={id.data} producerId={id.data} />
        </WorkspaceAccess>
      </ShoppingAccess>
    </main>
  );
}
