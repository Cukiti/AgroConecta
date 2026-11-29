import type { Metadata } from 'next';
import { PasswordResetForm } from '../components/password-reset-form';
export const metadata: Metadata = {
  title: 'Nueva contraseña · AgroConecta',
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
};
export default function ResetPage() {
  return (
    <main id="contenido" tabIndex={-1} className="auth-main">
      <PasswordResetForm mode="confirm" />
    </main>
  );
}
import '../auth.css';
