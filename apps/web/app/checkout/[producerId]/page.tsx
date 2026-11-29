import { notFound } from 'next/navigation';
import { directItemSchema, uuidSchema } from '@agroconecta/contracts';
import { CheckoutWorkspace } from '../../components/checkout-workspace';
import { ShoppingAccess } from '../../components/shopping-access';
import { WorkspaceAccess } from '../../components/workspace-access';
import '../../purchase.css';

export const metadata = {
  title: 'Confirmar compra · AgroConecta',
  robots: { index: false, follow: false },
};

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ producerId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const id = uuidSchema.safeParse((await params).producerId);
  if (!id.success) notFound();
  const { productId, quantity } = await searchParams;
  const direct = directItemSchema.safeParse({ productId, quantity });
  if ((productId !== undefined || quantity !== undefined) && !direct.success) notFound();
  return (
    <main id="contenido" tabIndex={-1} className="account-main purchase-main">
      <ShoppingAccess>
        <WorkspaceAccess role="client">
          <CheckoutWorkspace key={[id.data, productId, quantity].join(':')} producerId={id.data} directItem={direct.data} />
        </WorkspaceAccess>
      </ShoppingAccess>
    </main>
  );
}
