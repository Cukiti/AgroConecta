'use client';
import { PixelLink, PixelButton } from './pixel-controls';

import { useState, type FormEvent } from 'react';
import { resetConfirmInputSchema, resetRequestInputSchema } from '@agroconecta/contracts';
import { ApiError, apiRequest, useAuth } from './auth-provider';
import { PixelIcon } from './pixel-icon';

export function PasswordResetForm({ mode }: { mode: 'request' | 'confirm' }) {
  const confirm = mode === 'confirm';
  const { refresh } = useAuth();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [token, setToken] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    // Read on interaction, keep only in memory, and remove from browser history.
    const rawToken = confirm
      ? (token ?? new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '')
      : '';
    if (confirm) {
      setToken(rawToken);
      window.history.replaceState(null, '', window.location.pathname);
    }
    const parsed = confirm
      ? resetConfirmInputSchema.safeParse({
          token: rawToken,
          password: String(data.get('password') ?? ''),
        })
      : resetRequestInputSchema.safeParse({ email: String(data.get('email') ?? '') });
    setError('');
    setFields({});
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0]);
        next[field] =
          field === 'email'
            ? 'Introduce un correo válido.'
            : field === 'password'
              ? 'Usa entre 15 y 128 caracteres.'
              : 'El enlace no es válido. Solicita uno nuevo.';
      }
      setFields(next);
      setError(next.token ?? 'Revisa los campos señalados.');
      const invalid = form.elements.namedItem(Object.keys(next)[0]);
      if (invalid instanceof HTMLElement) invalid.focus();
      return;
    }
    if (confirm && data.get('password') !== data.get('confirmation')) {
      setFields({ confirmation: 'Las contraseñas no coinciden.' });
      (form.elements.namedItem('confirmation') as HTMLElement)?.focus();
      return;
    }
    setBusy(true);
    try {
      await apiRequest(`/auth/password-reset/${mode}`, parsed.data);
      if (confirm) void refresh();
      setToken(null);
      form.reset();
      setDone(true);
    } catch (failure) {
      setError(
        failure instanceof ApiError && failure.code === 'INVALID_RESET_TOKEN'
          ? 'El enlace venció, ya se usó o no es válido. Solicita uno nuevo.'
          : failure instanceof ApiError && failure.status === 429
            ? 'Has realizado varios intentos. Espera unos minutos antes de volver a intentarlo.'
            : !confirm && failure instanceof ApiError && failure.status === 503
              ? 'El envío del enlace está temporalmente fuera de servicio. Inténtalo más tarde.'
              : 'No pudimos procesar la solicitud. Inténtalo de nuevo más tarde.',
      );
      for (const name of ['password', 'confirmation']) {
        const field = form.elements.namedItem(name);
        if (field instanceof HTMLInputElement) field.value = '';
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-card" aria-labelledby="reset-title">
      <p className="eyebrow">Tu cuenta</p>
      <h1 id="reset-title">{confirm ? 'Nueva contraseña' : 'Recupera tu acceso'}</h1>
      {done ? (
        <div role="status">
          <PixelIcon name={confirm ? 'password' : 'recover'} state="success" />
          <p>
            {confirm
              ? 'Contraseña actualizada. Tus sesiones anteriores se han cerrado.'
              : 'Si la cuenta puede recuperarse, recibirás un enlace. Revisa tu correo y la carpeta de spam.'}
          </p>
          {!confirm && (
            <p>
              El enlace dura 15 minutos. Si solicitas otro, usa el más reciente. Si no llega, puedes
              volver a intentarlo en unos minutos.
            </p>
          )}
          <PixelLink icon="login" className="button" href="/iniciar-sesion">
            Volver a iniciar sesión
          </PixelLink>
        </div>
      ) : (
        <>
          <p className="muted">
            {confirm
              ? 'Elige una contraseña de 15 a 128 caracteres. Puedes usar espacios.'
              : 'Escribe el correo de tu cuenta. Si existe, te llega un enlace para elegir otra contraseña.'}
          </p>
          <form onSubmit={submit} noValidate aria-busy={busy}>
            {confirm ? (
              <>
                <div className="field">
                  <label htmlFor="password">Nueva contraseña</label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    minLength={15}
                    maxLength={128}
                    required
                    aria-invalid={!!fields.password}
                    aria-describedby={fields.password ? 'password-error' : undefined}
                  />
                  {fields.password && (
                    <p className="field-error" id="password-error">
                      {fields.password}
                    </p>
                  )}
                </div>
                <div className="field">
                  <label htmlFor="confirmation">Repite la nueva contraseña</label>
                  <input
                    id="confirmation"
                    name="confirmation"
                    type="password"
                    autoComplete="new-password"
                    maxLength={128}
                    required
                    aria-invalid={!!fields.confirmation}
                    aria-describedby={fields.confirmation ? 'confirmation-error' : undefined}
                  />
                  {fields.confirmation && (
                    <p className="field-error" id="confirmation-error">
                      {fields.confirmation}
                    </p>
                  )}
                </div>
              </>
            ) : (
              <div className="field">
                <label htmlFor="email">Correo electrónico</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  required
                  aria-invalid={!!fields.email}
                  aria-describedby={fields.email ? 'email-error' : undefined}
                />
                {fields.email && (
                  <p className="field-error" id="email-error">
                    {fields.email}
                  </p>
                )}
              </div>
            )}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <PixelButton
              icon={confirm ? 'password' : 'recover'}
              pixelState={busy ? 'pending' : error ? 'error' : 'idle'}
              className="full"
              disabled={busy}
              type="submit"
            >
              {busy ? 'Procesando…' : confirm ? 'Guardar nueva contraseña' : 'Solicitar enlace'}
            </PixelButton>
          </form>
          <p className="auth-switch">
            <PixelLink
              icon={confirm ? 'recover' : 'login'}
              href={confirm ? '/recuperar-contrasena' : '/iniciar-sesion'}
            >
              {confirm ? 'Solicitar un enlace nuevo' : 'Volver a iniciar sesión'}
            </PixelLink>
          </p>
        </>
      )}
    </section>
  );
}
