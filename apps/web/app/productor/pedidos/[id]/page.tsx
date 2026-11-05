import { notFound } from 'next/navigation';
import { uuidSchema } from '@agroconecta/contracts';
import { OrdersWorkspace } from '../../../components/orders-workspace';

export const metadata = {
  title: 'Detalle del pedido · AgroConecta',
  robots: { index: false, follow: false },
};

export default async function ProducerOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const id = uuidSchema.safeParse((await params).id);
  if (!id.success) notFound();
  return <OrdersWorkspace role="producer" id={id.data} />;
}
