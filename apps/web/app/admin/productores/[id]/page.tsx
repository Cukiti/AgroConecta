import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { uuidSchema } from '@agroconecta/contracts';
export const metadata: Metadata = {
  title: 'Revisión de productor · AgroConecta',
  robots: { index: false, follow: false },
};
export default async function ProducerReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const parsed = uuidSchema.safeParse((await params).id);
  if (!parsed.success) notFound();
  return null;
}
