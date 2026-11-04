import type { Metadata } from 'next';
import { AuthForm } from '../components/auth-form';
export const metadata: Metadata = { title: 'Crear cuenta · AgroConecta' };
export default function RegisterPage() {
  return (
    <main id="contenido" className="auth-main">
      <AuthForm mode="register" />
    </main>
  );
}
