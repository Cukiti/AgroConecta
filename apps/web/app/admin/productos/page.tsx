import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { uuidSchema } from '@agroconecta/contracts';
import { AdminProductsWorkspace } from '../../components/admin-products-workspace';
export const metadata: Metadata = {
  title: 'Moderar productos · AgroConecta',
  robots: { index: false, follow: false },
};
export default async function ModerationPage({
  searchParams,
}: {
  searchParams: Promise<{ productor?: string | string[]; ocultos?: string | string[] }>;
}) {
  const { productor: value, ocultos } = await searchParams;
  if (value !== undefined && !uuidSchema.safeParse(value).success) notFound();
  return <AdminProductsWorkspace initialProducer={typeof value === 'string' ? value : ''}
    initialHidden={ocultos === 'true' ? 'true' : ''} />;
}
