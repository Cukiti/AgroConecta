'use client';
import { PixelLink, PixelButton } from './pixel-controls';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { authResponseSchema, emailSchema, loginInputSchema, registerInputSchema } from '@agroconecta/contracts';
import { ApiError, apiRequest, useAuth } from './auth-provider';
import { PixelIcon } from './pixel-icon';
import { RoleStage, type Role } from './personajes/role-stage';
import stageStyles from './personajes/role-stage.module.css';

import { directCheckout, purchaseLogin, type PurchaseIntent } from '../lib/purchase-intent';
import { touchCart } from './cart-cue';

export function AuthForm({ mode, intent, initialRole }: { mode: 'login' | 'register'; intent?: PurchaseIntent; initialRole?: Role }) {
  const authHref = (path: string) => intent ? purchaseLogin(intent, path) : path;
  const register = mode === 'register';
  const router = useRouter();
  const { session, accept } = useAuth();
  const [role, setRole] = useState<Role | null>(initialRole ?? null);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const steps =
    role === 'producer'
      ? (['name', 'email', 'password', 'businessName', 'location'] as const)
      : (['name', 'email', 'password'] as const);
  const currentIndex = Math.min(step, steps.length - 1);
  const current = steps[currentIndex];
  const visible = (id: (typeof steps)[number]) => !register || current === id;
  useEffect(() => {
    if (!register || !role) return;
    document.getElementById(current)?.focus();
  }, [current, register, role]);
  function nextStep() {
    const form = formRef.current;
    if (!form) return;
    const raw = String(new FormData(form).get(current) ?? '');
    const message =
      current === 'password'
        ? raw.length < 15 || raw.length > 128
          ? 'Usa entre 15 y 128 caracteres.'
          : ''
        : current === 'email'
          ? emailSchema.safeParse(raw.trim()).success
            ? ''
            : 'Escribe un correo electrónico válido.'
          : raw.trim()
            ? ''
            : 'Completa este campo con un valor válido.';
    const key =
      current === 'businessName'
        ? 'producer.businessName'
        : current === 'location'
          ? 'producer.location'
          : current;
    if (message) {
      setFields({ [key]: message });
      document.getElementById(current)?.focus();
      return;
    }
    setFields({});
    setError('');
    setStep(currentIndex + 1);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || (register && !role)) return;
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
              ? 'Escribe un correo electrónico válido.'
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
        const signedIn = authResponseSchema.parse(response);
        accept(signedIn);
        if (!intent || signedIn.data.role !== 'client') router.replace('/cuenta');
        else if (intent.action === 'buy') router.replace(directCheckout(intent));
        else {
          try {
            await apiRequest('/customer/cart/items/' + intent.productId, {
              quantity: intent.quantity,
              ...(intent.action === 'quick-cart' ? { increment: true } : {}),
            }, signedIn.meta.csrfToken, 'PUT');
            touchCart();
            router.replace('/carrito');
          } catch {
            router.replace('/productos/' + intent.productId + '?quantity=' + encodeURIComponent(intent.quantity));
          }
        }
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
        <PixelLink icon="login" className="button full" href={authHref('/iniciar-sesion')}>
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
  const card = (
    <section className="auth-card">
      {!register && (
        <>
          <p className="eyebrow">BIENVENIDO DE NUEVO</p>
          <h1>Inicia sesión</h1>
          <p className="muted">{intent ? 'Entra con tu cuenta de cliente para continuar con esta compra.' : 'Entra para comprar, publicar o revisar tus pedidos.'}</p>
        </>
      )}
      <form ref={formRef} onSubmit={submit} noValidate aria-busy={busy}>
        {register && (
          <p className="muted" aria-live="polite">
            Paso {currentIndex + 1} de {steps.length}. Te registras como{' '}
            {role === 'producer' ? 'productor' : 'cliente'}.
          </p>
        )}
        {register && (
          <div className="field" hidden={!visible('name')}>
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
        <div className="field" hidden={!visible('email')}>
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
        <div className="field" hidden={!visible('password')}>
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
            <div className="form-divider" hidden={!visible('businessName')} />
            <div className="field" hidden={!visible('businessName')}>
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
            <div className="field" hidden={!visible('location')}>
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
            <p className="notice" hidden={!visible('location')}>
              Tu perfil permanecerá privado hasta que un administrador lo apruebe.
            </p>
          </>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {register && currentIndex > 0 && (
          <PixelButton
            type="button"
            icon="previous"
            className="secondary"
            onClick={() => setStep(currentIndex - 1)}
          >
            Atrás
          </PixelButton>
        )}
        {register && currentIndex < steps.length - 1 ? (
          <PixelButton type="button" icon="next" className="full" onClick={nextStep}>
            Siguiente
          </PixelButton>
        ) : (
          <PixelButton
            icon={register ? 'register' : 'login'}
            pixelState={busy ? 'pending' : error ? 'error' : 'idle'}
            className="full"
            disabled={busy}
            type="submit"
          >
            {busy ? (register ? 'Creando tu cuenta…' : 'Iniciando sesión…') : register ? 'Crear cuenta' : 'Iniciar sesión'}
          </PixelButton>
        )}
      </form>
      <p className="auth-switch">
        {register ? '¿Ya tienes una cuenta?' : '¿Todavía no tienes cuenta?'}{' '}
        <PixelLink
          icon={register ? 'login' : 'register'}
          href={authHref(register ? '/iniciar-sesion' : '/registro')}
        >
          {register ? 'Inicia sesión' : 'Regístrate'}
        </PixelLink>
      </p>
      {!register && (
        <p className="muted footnote">
          <PixelLink icon="recover" href="/recuperar-contrasena">
            ¿Olvidaste tu contraseña?
          </PixelLink>
        </p>
      )}
    </section>
  );
  if (!register) return <div className={stageStyles.login}>{card}</div>;
  return (
    <div className={stageStyles.intro}>
      <p className="eyebrow">CRECE CON TU COMUNIDAD</p>
      <h1>Crea tu cuenta</h1>
      <p>
        {role
          ? `Te registras como ${role === 'producer' ? 'productor' : 'cliente'}. Si quieres cambiar, elige el otro personaje.`
          : 'Elige si vas a pedir en el mercado o a publicar tu cosecha.'}
      </p>
      <RoleStage
        hoveredRole={null}
        selectedRole={role}
        onSelect={(next) => {
          setRole(next);
          setError('');
          setFields({});
        }}
      >
        {role ? card : null}
      </RoleStage>
    </div>
  );
}
