import { OrdersWorkspace } from '../../components/orders-workspace';

export const metadata = {
  title: 'Mis pedidos · AgroConecta',
  robots: { index: false, follow: false },
};

export default function CustomerOrdersPage() {
  return <OrdersWorkspace role="client" />;
}
