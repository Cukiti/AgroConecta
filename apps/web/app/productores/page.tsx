import type { Metadata } from 'next';
import { PublicProducers } from '../components/public-catalog';
export const metadata: Metadata = { title: 'Productores · AgroConecta' };
export default function ProducersPage() {
  return (
    <main id="contenido" className="account-main">
      <PublicProducers />
    </main>
  );
}
