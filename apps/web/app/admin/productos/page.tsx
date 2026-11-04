import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { uuidSchema } from '@agroconecta/contracts';
import { ProductsWorkspace } from '../../components/products-workspace';
export const metadata: Metadata = {
  title: 'Moderar productos · AgroConecta',
  robots: { index: false, follow: false },
};
export default async function ModerationPage({
  searchParams,
}: {
  searchParams: Promise<{ productor?: string | string[] }>;
}) {
  const value = (await searchParams).productor;
  if (value !== undefined && !uuidSchema.safeParse(value).success) notFound();
  return <ProductsWorkspace admin initialProducer={typeof value === 'string' ? value : ''} />;
}
