import { OrdersWorkspace } from '../../components/orders-workspace';

export const metadata = {
  title: 'Mis pedidos · AgroConecta',
  robots: { index: false, follow: false },
};

export default async function CustomerOrdersPage({ searchParams }: { searchParams: Promise<{ vista?: string | string[] }> }) {
  const { vista } = await searchParams;
  return <OrdersWorkspace role="client" initialView={vista === 'historial' ? 'done' : vista === 'en-curso' ? 'open' : 'all'} />;
}
