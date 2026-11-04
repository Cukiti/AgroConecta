import type { Metadata } from 'next';
import { AdministrationWorkspace } from '../../components/administration-workspace';
export const metadata: Metadata = {
  title: 'Usuarios · AgroConecta',
  robots: { index: false, follow: false },
};
export default function UsersPage() {
  return <AdministrationWorkspace initialTab="users" />;
}
