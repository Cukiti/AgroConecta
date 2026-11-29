import type { Metadata } from 'next';
import { purchaseIntentSchema } from '../lib/purchase-intent';
import { readSavedIntent } from '../lib/saved-intent';
import { AuthForm } from '../components/auth-form';
export const metadata: Metadata = { title: 'Iniciar sesión · AgroConecta' };
export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { productId, quantity, producerId, action, volver, guardar } = await searchParams;
  const intent = purchaseIntentSchema.safeParse({ productId, quantity, producerId, action }).data;
  return (
    <main id="contenido" tabIndex={-1} className="auth-main auth-with-figures">
      <AuthForm mode="login" intent={intent} savedIntent={readSavedIntent(volver, guardar)} />
    </main>
  );
}
import '../auth.css';
