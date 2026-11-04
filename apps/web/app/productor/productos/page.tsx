import type { Metadata } from 'next';
import { ProductsWorkspace } from '../../components/products-workspace';
export const metadata: Metadata = {
  title: 'Mis productos · AgroConecta',
  robots: { index: false, follow: false },
};
export default function ProductsPage() {
  return <ProductsWorkspace />;
}
