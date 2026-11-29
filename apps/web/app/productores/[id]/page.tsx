import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { uuidSchema } from '@agroconecta/contracts';
import { PublicProducer } from '../../components/public-catalog';
export const metadata: Metadata = { title: 'Perfil y catálogo · AgroConecta' };
export default async function ProducerPage({ params }: { params: Promise<{ id: string }> }) {
  const parsed = uuidSchema.safeParse((await params).id);
  if (!parsed.success) notFound();
  return (
    <main id="contenido" tabIndex={-1} className="account-main farm-main">
      <PublicProducer id={parsed.data} key={parsed.data} />
    </main>
  );
}
