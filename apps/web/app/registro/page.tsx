import type { Metadata } from 'next';
import { AuthForm } from '../components/auth-form';
export const metadata: Metadata = { title: 'Crear cuenta · AgroConecta' };
export default function RegisterPage() {
  return (
    <main id="contenido" tabIndex={-1} className="auth-main auth-with-figures">
      <AuthForm mode="register" />
    </main>
  );
}
