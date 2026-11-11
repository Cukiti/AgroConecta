'use client';
import { PixelLink, PixelButton } from './pixel-controls';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { loginInputSchema, registerInputSchema } from '@agroconecta/contracts';
import { ApiError, apiRequest, useAuth } from './auth-provider';
import { PixelIcon } from './pixel-icon';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const register = mode === 'register';
  const router = useRouter();
  const { session, accept } = useAuth();
  const [role, setRole] = useState<'client' | 'producer'>('client');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const input = {
      email: String(data.get('email') ?? ''),
      password: String(data.get('password') ?? ''),
      ...(register
        ? {
            name: String(data.get('name') ?? ''),
            role,
            ...(role === 'producer'
              ? {
                  producer: {
                    businessName: String(data.get('businessName') ?? ''),
                    location: String(data.get('location') ?? ''),
                  },
                }
              : {}),
          }
        : {}),
    };
    const result = (register ? registerInputSchema : loginInputSchema).safeParse(input);
    setFields({});
    setError('');
    if (!result.success) {
      const next: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const field = issue.path.join('.');
        next[field] =
          field === 'password'
            ? 'Usa entre 15 y 128 caracteres.'
            : field === 'email'
              ? 'Introduce un correo electrónico válido.'
              : 'Completa este campo con un valor válido.';
      }
      setFields(next);
      setError('Revisa los campos indicados.');
      const first = Object.keys(next)[0].split('.').at(-1);
      const element = form.elements.namedItem(first ?? '');
      if (element instanceof HTMLElement) element.focus();
      return;
    }
    setBusy(true);
    try {
      const response = await apiRequest(register ? '/auth/register' : '/auth/login', result.data);
      if (register) {
        form.reset();
        setCreated(true);
      } else {
        accept(response);
        router.replace('/cuenta');
      }
    } catch (failure) {
      const password = form.elements.namedItem('password');
      if (password instanceof HTMLInputElement) password.value = '';
      if (failure instanceof ApiError)
        setError(
          failure.code === 'EMAIL_UNAVAILABLE'
            ? 'No puedes registrarte con ese correo. Prueba iniciar sesión o utiliza otro correo.'
            : failure.status === 429
              ? 'El acceso está temporalmente limitado. Espera unos minutos antes de intentarlo de nuevo.'
              : failure.code === 'INVALID_CREDENTIALS'
                ? 'No pudimos iniciar sesión con esos datos. Revisa el correo y la contraseña.'
                : failure.status === 400
                  ? 'Revisa los datos del formulario e inténtalo de nuevo.'
                  : 'No pudimos completar la solicitud. Inténtalo de nuevo.',
        );
      else setError('No pudimos conectar. Comprueba tu conexión e inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }
  if (session)
    return (
      <section className="auth-card">
        <p className="eyebrow">SESIÓN ACTIVA</p>
        <h1>Ya has iniciado sesión</h1>
        <p>Puedes continuar desde tu cuenta.</p>
        <PixelLink icon="account" className="button" href="/cuenta">
          Ir a mi cuenta
        </PixelLink>
      </section>
    );
  if (created)
    return (
      <section className="auth-card">
        <div className="success-icon" aria-hidden="true">
          <PixelIcon name="register" state="success" />
        </div>
        <h1>Tu cuenta está creada</h1>
        <p role="status">
          Ya puedes iniciar sesión.{' '}
          {role === 'producer' &&
            'Tu perfil de productor está pendiente de aprobación y todavía no es público.'}
        </p>
        <PixelLink icon="login" className="button full" href="/iniciar-sesion">
          Iniciar sesión
        </PixelLink>
      </section>
    );
  const fieldError = (key: string) =>
    fields[key] ? (
      <span className="field-error" id={`${key}-error`}>
        {fields[key]}
      </span>
    ) : null;
  return (
    <section className="auth-card">
      <p className="eyebrow">{register ? 'CRECE CON TU COMUNIDAD' : 'BIENVENIDO DE NUEVO'}</p>
      <h1>{register ? 'Crea tu cuenta' : 'Inicia sesión'}</h1>
      <p className="muted">
        {register
          ? 'Productor publica. Cliente pide. El pago de esta demo es simulado.'
          : 'Entra para publicar, pedir o revisar, según tu cuenta.'}
      </p>
      <form onSubmit={submit} noValidate aria-busy={busy}>
        {register && (
          <fieldset className="role-choice" disabled={busy}>
            <legend>Quiero registrarme como</legend>
            <label className={role === 'client' ? 'selected' : ''}>
              <input
                type="radio"
                name="role"
                value="client"
                checked={role === 'client'}
                onChange={() => setRole('client')}
              />
              <span>
                <strong>Cliente</strong>
                <small>Pide en el mercado y sigue el retiro</small>
              </span>
            </label>
            <label className={role === 'producer' ? 'selected' : ''}>
              <input
                type="radio"
                name="role"
                value="producer"
                checked={role === 'producer'}
                onChange={() => setRole('producer')}
              />
              <span>
                <strong>Productor</strong>
                <small>Publica caja, saco, docena o unidad</small>
              </span>
            </label>
          </fieldset>
        )}
        {register && (
          <div className="field">
            <label htmlFor="name">Nombre completo</label>
            <input
              id="name"
              name="name"
              autoComplete="name"
              maxLength={120}
              required
              aria-invalid={!!fields.name}
              aria-describedby={fields.name ? 'name-error' : undefined}
              disabled={busy}
            />
            {fieldError('name')}
          </div>
        )}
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
            disabled={busy}
          />
          {fieldError('email')}
        </div>
        <div className="field">
          <div className="field-heading">
            <label htmlFor="password">Contraseña</label>
            <button
              type="button"
              className="password-toggle"
              aria-pressed={showPassword}
              aria-controls="password"
              onClick={() => setShowPassword((current) => !current)}
            >
              <PixelIcon name="password" variant="on-light" />
              <span>{showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}</span>
            </button>
          </div>
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={register ? 'new-password' : 'current-password'}
            required
            aria-invalid={!!fields.password}
            aria-describedby={
              fields.password ? 'password-error' : register ? 'password-help' : undefined
            }
            disabled={busy}
          />
          {register && (
            <small id="password-help">
              Entre 15 y 128 caracteres. Puedes usar una frase con espacios.
            </small>
          )}
          {fieldError('password')}
        </div>
        {register && role === 'producer' && (
          <>
            <div className="form-divider" />
            <div className="field">
              <label htmlFor="businessName">Nombre de tu negocio o finca</label>
              <input
                id="businessName"
                name="businessName"
                maxLength={160}
                required
                disabled={busy}
                aria-invalid={!!fields['producer.businessName']}
                aria-describedby={
                  fields['producer.businessName'] ? 'producer.businessName-error' : undefined
                }
              />
              {fieldError('producer.businessName')}
            </div>
            <div className="field">
              <label htmlFor="location">Ubicación</label>
              <input
                id="location"
                name="location"
                autoComplete="address-level2"
                maxLength={200}
                required
                disabled={busy}
                aria-invalid={!!fields['producer.location']}
                aria-describedby={
                  fields['producer.location'] ? 'producer.location-error' : undefined
                }
              />
              {fieldError('producer.location')}
              <small>Indica tu comunidad, municipio o provincia.</small>
            </div>
            <p className="notice">
              Tu perfil permanecerá privado hasta que un administrador lo apruebe.
            </p>
          </>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <PixelButton
          icon={register ? 'register' : 'login'}
          pixelState={busy ? 'pending' : error ? 'error' : 'idle'}
          className="full"
          disabled={busy}
          type="submit"
        >
          {busy ? 'Procesando…' : register ? 'Crear cuenta' : 'Iniciar sesión'}
        </PixelButton>
      </form>
      <p className="auth-switch">
        {register ? '¿Ya tienes una cuenta?' : '¿Aún no tienes cuenta?'}{' '}
        <PixelLink
          icon={register ? 'login' : 'register'}
          href={register ? '/iniciar-sesion' : '/registro'}
        >
          {register ? 'Inicia sesión' : 'Regístrate'}
        </PixelLink>
      </p>
      {!register && (
        <p className="muted footnote">
          <PixelLink icon="recover" href="/recuperar-contrasena">
            ¿Olvidó su contraseña?
          </PixelLink>
        </p>
      )}
    </section>
  );
}
