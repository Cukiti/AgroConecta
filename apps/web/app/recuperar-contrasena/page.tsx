import type { Metadata } from 'next';
import { PasswordResetForm } from '../components/password-reset-form';
export const metadata: Metadata = {
  title: 'Recuperar acceso · AgroConecta',
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
};
export default function RecoveryPage() {
  return (
    <main id="contenido" className="auth-main">
      <PasswordResetForm mode="request" />
    </main>
  );
}
