import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { stockSchema, uuidSchema } from '@agroconecta/contracts';
import { PublicProduct } from '../../components/product-detail';
import { catalogReturnHref } from '../../lib/catalog-query';
import '../../valley.css';
import '../../product-detail.css';
export const metadata: Metadata = { title: 'Detalle de producto · AgroConecta' };
export default async function ProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ quantity?: string; volver?: string }> }) {
  const parsed = uuidSchema.safeParse((await params).id);
  if (!parsed.success) notFound();
  const query = await searchParams;
  const quantity = stockSchema.safeParse(query.quantity).data;
  return (
    <main id="contenido" tabIndex={-1} className="detail-main">
      <PublicProduct id={parsed.data} initialQuantity={quantity} returnTo={catalogReturnHref(query.volver)} key={`${parsed.data}:${quantity}`} />
    </main>
  );
}
