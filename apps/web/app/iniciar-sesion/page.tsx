import type { Metadata } from 'next';
import { AuthForm } from '../components/auth-form';
export const metadata: Metadata = { title: 'Iniciar sesión · AgroConecta' };
export default function LoginPage() {
  return (
    <main id="contenido" tabIndex={-1} className="auth-main auth-with-figures">
      <AuthForm mode="login" />
    </main>
  );
}
