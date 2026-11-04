import type { Metadata } from 'next';
import { AdministrationWorkspace } from '../../components/administration-workspace';
export const metadata: Metadata = {
  title: 'Revisar productores · AgroConecta',
  robots: { index: false, follow: false },
};
export default function ProducersPage() {
  return <AdministrationWorkspace initialTab="producers" />;
}
