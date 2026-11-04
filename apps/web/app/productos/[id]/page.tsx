import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { uuidSchema } from '@agroconecta/contracts';
import { PublicProduct } from '../../components/public-catalog';
export const metadata: Metadata = { title: 'Detalle de producto · AgroConecta' };
export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const parsed = uuidSchema.safeParse((await params).id);
  if (!parsed.success) notFound();
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <PublicProduct id={parsed.data} key={parsed.data} />
    </main>
  );
}
