import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Gallery } from './gallery';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Componentes · AgroConecta', robots: { index: false, follow: false } };

export default function UiPage() {
  if (process.env.NODE_ENV !== 'development' && process.env.AGRO_UI_PREVIEW !== 'local') notFound();
  return <Gallery />;
}
