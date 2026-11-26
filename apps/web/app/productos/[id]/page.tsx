import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { stockSchema, uuidSchema } from '@agroconecta/contracts';
import { PublicProduct } from '../../components/public-catalog';
export const metadata: Metadata = { title: 'Detalle de producto · AgroConecta' };
export default async function ProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ quantity?: string }> }) {
  const parsed = uuidSchema.safeParse((await params).id);
  if (!parsed.success) notFound();
  const quantity = stockSchema.safeParse((await searchParams).quantity).data;
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <PublicProduct id={parsed.data} initialQuantity={quantity} key={`${parsed.data}:${quantity}`} />
    </main>
  );
}
