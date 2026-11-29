'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { resetConfirmInputSchema, resetRequestInputSchema, resetTokenInputSchema, z } from '@agroconecta/contracts';
import { AuthField, AuthSprout, PasswordField } from './auth-fields';
import { ApiError, apiRequest, useAuth } from './auth-provider';
import { PixelButton, PixelLink } from './pixel-controls';
import { useClientReady } from './use-client-ready';

const resetCheckSchema = z.object({ data: z.object({ valid: z.boolean() }) });

function clearFragment() {
  const { hash, pathname, search } = window.location;
  if (hash) window.history.replaceState(window.history.state, '', pathname + search);
}

export function PasswordResetForm({ mode }: { mode: 'request' | 'confirm' }) {
  const confirm = mode === 'confirm';
  const { refresh } = useAuth();
  const ready = useClientReady();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [state, setState] = useState<'checking' | 'valid' | 'invalid' | 'error'>('checking');
  const [attempt, retry] = useState(0);
  const token = useRef<string | undefined>(undefined);
  const submitting = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!confirm) return;
    let current = true;
    let revision = 0;
    async function checkLink() {
      const version = ++revision;
      const { hash } = window.location;
      if (hash || token.current === undefined) {
        const parts = new URLSearchParams(hash.slice(1)).getAll('token');
        const value = resetTokenInputSchema.safeParse({ token: parts.length === 1 ? parts[0] : undefined });
        token.current = value.success ? value.data.token : '';
        if (!value.success) clearFragment();
      }
      const candidate = token.current;
      await Promise.resolve();
      if (!current || version !== revision) return;
      if (!candidate) { setState('invalid'); return; }
      setState('checking');
      try {
        const result = resetCheckSchema.parse(await apiRequest('/auth/password-reset/check', { token: candidate }));
        if (current && version === revision) {
          if (!result.data.valid) { token.current = ''; clearFragment(); }
          setState(result.data.valid ? 'valid' : 'invalid');
        }
      } catch {
        if (current && version === revision) setState('error');
      }
    }
    function changed() {
      token.current = undefined;
      setDone(false);
      setError('');
      setFields({});
      setPassword('');
      setConfirmation('');
      setState('checking');
      void checkLink();
    }
    void checkLink();
    window.addEventListener('hashchange', changed);
    return () => { current = false; window.removeEventListener('hashchange', changed); };
  }, [confirm, attempt]);

  useEffect(() => { if (done || state === 'invalid') title.current?.focus(); }, [done, state]);

  function clearField(id: string) {
    if (fields[id]) setFields((current) => ({ ...current, [id]: '' }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || (confirm && state !== 'valid')) return;
    setError('');
    const candidate = token.current;
    const parsed = confirm ? resetConfirmInputSchema.safeParse({ token: candidate, password })
      : resetRequestInputSchema.safeParse({ email });
    if (!parsed.success) {
      const invalid = confirm ? 'password' : 'email';
      setFields({ [invalid]: confirm ? 'Usa entre 15 y 128 caracteres.' : 'Escribe un correo electrónico válido.' });
      document.getElementById(invalid)?.focus();
      return;
    }
    if (confirm && password !== confirmation) {
      setFields({ confirmation: 'Las contraseñas no coinciden.' });
      document.getElementById('confirmation')?.focus();
      return;
    }
    submitting.current = true;
    setFields({});
    setBusy(true);
    try {
      await apiRequest(`/auth/password-reset/${mode}`, parsed.data);
      if (confirm && candidate !== token.current) return;
      token.current = '';
      if (confirm) clearFragment();
      setPassword('');
      setConfirmation('');
      setDone(true);
      if (confirm) void refresh();
    } catch (failure) {
      if (confirm && candidate !== token.current) return;
      if (failure instanceof ApiError && failure.code === 'INVALID_RESET_TOKEN') {
        token.current = '';
        clearFragment();
        setPassword('');
        setConfirmation('');
        setState('invalid');
      } else {
        setError(failure instanceof ApiError && failure.status === 429
          ? 'Has realizado varios intentos. Espera unos minutos antes de volver a intentarlo.'
          : !confirm && failure instanceof ApiError && failure.status === 503
            ? 'El envío del enlace está temporalmente fuera de servicio. Inténtalo más tarde.'
            : 'No pudimos procesar la solicitud. Inténtalo de nuevo más tarde.');
      }
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  const invalidLink = confirm && state === 'invalid';
  const headline = done ? confirm ? 'Contraseña actualizada' : 'Revisa tu correo'
    : invalidLink ? 'Enlace de recuperación inválido' : confirm ? 'Nueva contraseña' : 'Recupera tu acceso';
  return <section className="auth-card recovery-card" aria-labelledby="reset-title">
    <h1 id="reset-title" tabIndex={-1} ref={title}>{headline}</h1>
    {done ? <div className="auth-result">
      <AuthSprout />
      <p role="status">{confirm ? 'Tus sesiones anteriores se han cerrado.'
        : 'Si la cuenta puede recuperarse, recibirás un enlace. Revisa tu correo y la carpeta de spam.'}</p>
      {!confirm && <p>El enlace dura 15 minutos. Si solicitas otro, usa el más reciente.</p>}
      <PixelLink icon="login" variant="primary" href="/iniciar-sesion">Volver a iniciar sesión</PixelLink>
    </div> : invalidLink ? <>
      <p role="alert">El enlace venció, ya se usó o no es válido. Solicita uno nuevo.</p>
      <PixelLink icon="recover" variant="primary" href="/recuperar-contrasena">Solicitar un enlace nuevo</PixelLink>
    </> : confirm && state !== 'valid' ? <>
      {state === 'checking' ? <p role="status">Comprobando el enlace…</p> : <>
        <p role="alert">No pudimos comprobar el enlace. Inténtalo de nuevo cuando tengas conexión.</p>
        <PixelButton icon="refresh" onClick={() => { setState('checking'); retry((value) => value + 1); }}>Reintentar</PixelButton>
        <PixelLink icon="recover" href="/recuperar-contrasena">Solicitar un enlace nuevo</PixelLink>
      </>}
    </> : <>
      {!confirm && <p className="muted">Escribe el correo de tu cuenta para solicitar un enlace.</p>}
      <form method="post" onSubmit={(event) => void submit(event)} noValidate aria-busy={busy}>
        {confirm ? <>
          <PasswordField label="Nueva contraseña" purpose="new-password" value={password} strength disabled={busy}
            error={fields.password} onChange={(value) => { setPassword(value); clearField('password'); }} />
          <PasswordField id="confirmation" label="Repite la nueva contraseña" purpose="new-password" value={confirmation} disabled={busy}
            error={fields.confirmation} onChange={(value) => { setConfirmation(value); clearField('confirmation'); }} />
        </> : <AuthField id="email" label="Correo electrónico" type="email" autoComplete="email" maxLength={254} required disabled={busy}
          value={email} error={fields.email} onChange={(event) => { setEmail(event.target.value); clearField('email'); }} />}
        {error && <p className="form-error" role="alert">{error}</p>}
        <PixelButton icon={confirm ? 'password' : 'recover'} type="submit" className="full auth-stable-button"
          pixelState={busy ? 'pending' : error ? 'error' : 'idle'} disabled={busy || !ready}>
          {confirm ? 'Guardar nueva contraseña' : 'Solicitar enlace'}
        </PixelButton>
      </form>
      <p className="auth-switch"><PixelLink icon={confirm ? 'recover' : 'login'} href={confirm ? '/recuperar-contrasena' : '/iniciar-sesion'}>
        {confirm ? 'Solicitar un enlace nuevo' : 'Volver a iniciar sesión'}
      </PixelLink></p>
    </>}
  </section>;
}
