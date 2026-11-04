import type { Metadata } from 'next';
import { AuthForm } from '../components/auth-form';
export const metadata: Metadata = { title: 'Iniciar sesión · AgroConecta' };
export default function LoginPage() {
  return (
    <main id="contenido" className="auth-main">
      <AuthForm mode="login" />
    </main>
  );
}
