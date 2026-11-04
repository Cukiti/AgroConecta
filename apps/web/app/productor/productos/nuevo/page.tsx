import type { Metadata } from 'next';
import { ProductEditorWorkspace } from '../../../components/products-workspace';
export const metadata: Metadata = {
  title: 'Nuevo producto · AgroConecta',
  robots: { index: false, follow: false },
};
export default function CreateProductPage() {
  return <ProductEditorWorkspace />;
}
