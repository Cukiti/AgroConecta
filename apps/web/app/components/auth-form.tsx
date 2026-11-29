'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { authResponseSchema, loginInputSchema } from '@agroconecta/contracts';
import { directCheckout, purchaseLogin, type PurchaseIntent } from '../lib/purchase-intent';
import { consumeSavedProduct, savedLogin, savedPath } from '../lib/saved-intent';
import { AuthField, PasswordField } from './auth-fields';
import { ApiError, apiRequest, useAuth } from './auth-provider';
import { touchCart } from './cart-cue';
import { PixelButton, PixelLink } from './pixel-controls';
import { PixelIcon } from './pixel-icon';
import { RegistrationForm } from './registration-form';
import { useClientReady } from './use-client-ready';

type SavedIntent = { productId?: string };

function authHref(path: string, purchase?: PurchaseIntent, saved?: SavedIntent) {
  return purchase ? purchaseLogin(purchase, path) : saved ? savedLogin(saved.productId, path) : path;
}

function LoginForm({ intent, savedIntent }: { intent?: PurchaseIntent; savedIntent?: SavedIntent }) {
  const router = useRouter();
  const { session, accept } = useAuth();
  const ready = useClientReady();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<{ email?: string; password?: string }>({});
  const submitting = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setError('');
    setFields({});
    const input = loginInputSchema.safeParse({ email, password });
    if (!input.success) {
      const issues = input.error.flatten().fieldErrors;
      const next = { email: issues.email ? 'Escribe un correo electrónico válido.' : undefined,
        password: issues.password ? 'Escribe tu contraseña.' : undefined };
      setFields(next);
      document.getElementById(next.email ? 'email' : 'password')?.focus();
      return;
    }
    submitting.current = true;
    setBusy(true);
    try {
      const signedIn = authResponseSchema.parse(await apiRequest('/auth/login', input.data));
      accept(signedIn);
      if (signedIn.data.role !== 'client') { router.replace('/cuenta'); return; }
      if (intent?.action === 'buy') { router.replace(directCheckout(intent)); return; }
      if (intent) {
        try {
          await apiRequest(`/customer/cart/items/${intent.productId}`, {
            quantity: intent.quantity, ...(intent.action === 'quick-cart' ? { increment: true } : {}),
          }, signedIn.meta.csrfToken, 'PUT');
          touchCart();
          router.replace('/carrito');
        } catch {
          router.replace(`/productos/${intent.productId}?quantity=${encodeURIComponent(intent.quantity)}`);
        }
        return;
      }
      if (savedIntent) {
        let destination = savedPath;
        try {
          if (savedIntent.productId && consumeSavedProduct(savedIntent.productId)) {
            await apiRequest(`/customer/favorites/${savedIntent.productId}`, {}, signedIn.meta.csrfToken, 'PUT');
          }
        } catch {
          destination = `${savedPath}?aviso=no-guardado`;
        }
        router.replace(destination);
        return;
      }
      router.replace('/cuenta');
    } catch (failure) {
      setPassword('');
      setError(failure instanceof ApiError && failure.code === 'INVALID_CREDENTIALS'
        ? 'No pudimos iniciar sesión con esos datos. Revisa el correo y la contraseña.'
        : failure instanceof ApiError && failure.status === 429
          ? 'Has realizado varios intentos. Espera unos minutos antes de volver a intentarlo.'
          : 'No pudimos iniciar sesión. Comprueba tu conexión e inténtalo de nuevo.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (session && !busy) {
    const saved = savedIntent && !intent && session.data.role === 'client';
    return <section className="auth-card registration-card auth-result">
      <h1>Ya has iniciado sesión</h1>
      <PixelLink icon="account" variant="primary" href={saved ? savedPath : '/cuenta'}>{saved ? 'Ir a Guardados' : 'Ir a mi cuenta'}</PixelLink>
    </section>;
  }
  return <div className="auth-login-layout">
    <section className="auth-card auth-login-card" aria-labelledby="login-title">
      <h1 id="login-title">Inicia sesión</h1>
      {(intent || savedIntent) && <p className="muted">{intent ? 'Entra con tu cuenta de cliente para continuar con esta compra.' : 'Entra con tu cuenta de cliente para continuar a Guardados.'}</p>}
      <form method="post" onSubmit={(event) => void submit(event)} noValidate aria-busy={busy}>
        <AuthField id="email" label="Correo electrónico" type="email" autoComplete="email" maxLength={254} required
          value={email} onChange={(event) => { setEmail(event.target.value); setFields((current) => ({ ...current, email: undefined })); }}
          error={fields.email} disabled={busy} />
        <PasswordField value={password} onChange={(value) => { setPassword(value); setFields((current) => ({ ...current, password: undefined })); }}
          purpose="current-password" error={fields.password} disabled={busy} />
        <p className="auth-recovery-link"><PixelLink icon="recover" href="/recuperar-contrasena">¿Olvidaste tu contraseña?</PixelLink></p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <PixelButton icon="login" type="submit" className="full auth-stable-button" pixelState={busy ? 'pending' : error ? 'error' : 'idle'}
          aria-busy={busy} disabled={busy || !ready}>Iniciar sesión</PixelButton>
      </form>
      <p className="auth-switch">¿Todavía no tienes cuenta? <PixelLink icon="register" href={authHref('/registro', intent, savedIntent)}>Regístrate</PixelLink></p>
    </section>
    <div className="auth-login-illustration" aria-hidden="true"><PixelIcon name="brand-tree" /></div>
  </div>;
}

export function AuthForm({ mode, intent, savedIntent, initialRole }: {
  mode: 'login' | 'register'; intent?: PurchaseIntent; savedIntent?: SavedIntent; initialRole?: 'client' | 'producer';
}) {
  const { session } = useAuth();
  return mode === 'register' && !session
    ? <RegistrationForm initialRole={initialRole} loginHref={authHref('/iniciar-sesion', intent, savedIntent)} />
    : <LoginForm intent={intent} savedIntent={savedIntent} />;
}
