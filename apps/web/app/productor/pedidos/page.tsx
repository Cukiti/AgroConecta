import { OrdersWorkspace } from '../../components/orders-workspace';

export const metadata = {
  title: 'Pedidos del productor · AgroConecta',
  robots: { index: false, follow: false },
};

export default function ProducerOrdersPage() {
  return <OrdersWorkspace role="producer" />;
}
