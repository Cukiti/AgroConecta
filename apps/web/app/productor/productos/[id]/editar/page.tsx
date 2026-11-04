import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { uuidSchema } from '@agroconecta/contracts';
import { ProductEditorWorkspace } from '../../../../components/products-workspace';
export const metadata: Metadata = {
  title: 'Editar producto · AgroConecta',
  robots: { index: false, follow: false },
};
export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const result = uuidSchema.safeParse((await params).id);
  if (!result.success) notFound();
  return <ProductEditorWorkspace id={result.data} key={result.data} />;
}
