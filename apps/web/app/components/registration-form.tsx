'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { dominicanProvinces, registerInputSchema } from '@agroconecta/contracts';
import { formatDominicanPhone } from '../lib/public-phone';
import { ApiError, apiRequest } from './auth-provider';
import { AuthField, AuthSprout, FieldError, PasswordField } from './auth-fields';
import { PixelButton, PixelLink } from './pixel-controls';
import { PixelIcon } from './pixel-icon';

type Role = 'client' | 'producer';
type Step = 'Rol' | 'Datos' | 'Finca' | 'Listo';
type Field = 'name' | 'email' | 'password' | 'businessName' | 'province' | 'locality' | 'publicPhone';

const roles = {
  client: { label: 'Cliente', image: '/personajes/cliente-idle.webp', benefits: ['Encuentra productos locales', 'Pide directo a las fincas', 'Guarda tus favoritos'] },
  producer: { label: 'Productor', image: '/personajes/productor-idle.webp', benefits: ['Publica tu cosecha', 'Administra tu inventario', 'Recibe pedidos directos'] },
} as const;
const messages: Record<Field, string> = {
  name: 'Escribe tu nombre completo.', email: 'Escribe un correo electrónico válido.',
  password: 'Usa entre 15 y 128 caracteres.', businessName: 'Escribe el nombre de tu finca o negocio.',
  province: 'Selecciona una provincia.', locality: 'Usa hasta 160 caracteres.',
  publicPhone: 'Escribe 10 dígitos que comiencen con 809, 829 o 849.',
};
const empty = { name: '', email: '', password: '', businessName: '', province: '', locality: '', publicPhone: '' };

export function RegistrationForm({ initialRole, loginHref }: { initialRole?: Role; loginHref: string }) {
  const [role, setRole] = useState<Role | undefined>(initialRole);
  const [step, setStep] = useState<Step>('Rol');
  const [values, setValues] = useState(empty);
  const [fields, setFields] = useState<Partial<Record<Field, string>>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const focus = useRef<string | undefined>(undefined);
  const flow: Step[] = role === 'producer' ? ['Rol', 'Datos', 'Finca', 'Listo'] : ['Rol', 'Datos', 'Listo'];
  const index = flow.indexOf(step);

  useEffect(() => {
    if (busy) return;
    const field = focus.current;
    if (field) document.getElementById(field)?.focus();
    focus.current = undefined;
  }, [step, busy]);

  function go(next: Step, focusId = 'registration-title') {
    setError('');
    setFields({});
    focus.current = focusId;
    setStep(next);
  }
  function change(field: Field, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    if (fields[field]) setFields((current) => ({ ...current, [field]: undefined }));
  }
  function invalid(errors: Partial<Record<Field, string>>) {
    setFields(errors);
    const field = Object.keys(errors)[0];
    if (field) document.getElementById(field)?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!role || submitting.current || (step !== 'Datos' && step !== 'Finca')) return;
    setError('');
    const base = { name: values.name, email: values.email, password: values.password };
    if (step === 'Datos') {
      const result = registerInputSchema.safeParse({ ...base, role: 'client' });
      if (!result.success) {
        const errors: Partial<Record<Field, string>> = {};
        for (const issue of result.error.issues) {
          const key = issue.path[0] as Field;
          errors[key] = messages[key];
        }
        invalid(errors);
        return;
      }
      if (role === 'producer') { go('Finca'); return; }
    }
    if (step === 'Finca' && !values.province) { invalid({ province: messages.province }); return; }
    const input = registerInputSchema.safeParse(role === 'client' ? { ...base, role } : {
      ...base, role, producer: {
        businessName: values.businessName,
        location: [values.locality.trim(), values.province].filter(Boolean).join(', '),
        ...(values.publicPhone ? { publicPhone: values.publicPhone } : {}),
      },
    });
    if (!input.success) {
      const errors: Partial<Record<Field, string>> = {};
      for (const issue of input.error.issues) {
        const key = issue.path.at(-1) === 'location' ? 'locality' : issue.path.at(-1) as Field;
        errors[key] = messages[key];
      }
      invalid(errors);
      return;
    }
    submitting.current = true;
    setBusy(true);
    try {
      await apiRequest('/auth/register', input.data);
      setValues(empty);
      go('Listo');
    } catch (failure) {
      if (failure instanceof ApiError && failure.code === 'EMAIL_UNAVAILABLE') {
        const message = 'Ya hay una cuenta con ese correo. Prueba iniciar sesión o usa otro correo.';
        setFields({ email: message });
        focus.current = 'email';
        if (step === 'Finca') setStep('Datos');
      } else {
        setError(failure instanceof ApiError && failure.status === 429
          ? 'Has realizado varios intentos. Espera unos minutos antes de volver a intentarlo.'
          : 'No pudimos crear tu cuenta. Vuelve a intentarlo.');
      }
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  const fieldProps = (id: Field) => ({ id, value: values[id], error: fields[id], disabled: busy, onChange: (event: React.ChangeEvent<HTMLInputElement>) => change(id, event.target.value) });
  return <div className="registration-shell">
    <header className="registration-heading">
      <h1 id="registration-title" tabIndex={-1}>{step === 'Listo' ? 'Tu cuenta está creada' : 'Crea tu cuenta'}</h1>
      <ol className="registration-progress" aria-label="Progreso del registro">
        {flow.map((item, position) => <li key={item} aria-current={item === step ? 'step' : undefined} data-complete={position < index || undefined}>{item}</li>)}
      </ol>
    </header>
    {step === 'Rol' ? <>
      <div className="registration-roles" role="group" aria-label="Tipo de cuenta">
        {(['client', 'producer'] as const).map((key) => <button type="button" key={key} id={`role-${key}`}
          className="registration-role" aria-pressed={role === key} onClick={() => setRole(key)}>
          <span className="registration-selected" aria-hidden="true">✓</span>
          <Image src={roles[key].image} alt="" width={800} height={1200} loading="eager"
            sizes="(max-width: 700px) 35vw, 150px" className="registration-character" />
          <span className="registration-role-title"><PixelIcon name={key === 'client' ? 'account' : 'producers'} /><strong>{roles[key].label}</strong></span>
          <span className="registration-benefits">
            {roles[key].benefits.map((benefit) => <span key={benefit}><span aria-hidden="true">✓</span> {benefit}</span>)}
          </span>
        </button>)}
      </div>
      <div className="registration-actions registration-start">
        <PixelButton type="button" icon="next" disabled={!role} onClick={() => go('Datos')}>Continuar</PixelButton>
      </div>
    </> : step === 'Listo' ? <section className="auth-card registration-card auth-result">
      <AuthSprout />
      <p>{role === 'producer' ? 'Tu perfil de productor está pendiente de aprobación. Ya puedes iniciar sesión.' : 'Ya puedes iniciar sesión y explorar el mercado.'}</p>
      <PixelLink icon="login" variant="primary" href={loginHref}>Iniciar sesión</PixelLink>
    </section> : <section className="auth-card registration-card" aria-labelledby="registration-step-title">
      <h2 id="registration-step-title">{step === 'Datos' ? 'Tus datos' : 'Datos de tu finca'}</h2>
      <form method="post" onSubmit={(event) => void submit(event)} noValidate aria-busy={busy}>
        {step === 'Datos' ? <>
          <AuthField {...fieldProps('name')} label="Nombre completo" autoComplete="name" maxLength={120} required />
          <AuthField {...fieldProps('email')} label="Correo electrónico" type="email" autoComplete="email" maxLength={254} required />
          <PasswordField purpose="new-password" value={values.password} onChange={(value) => change('password', value)} strength error={fields.password} disabled={busy} />
        </> : <>
          <AuthField {...fieldProps('businessName')} label="Nombre de tu negocio o finca" autoComplete="organization" maxLength={160} required />
          <div className="registration-location">
            <div className="field auth-field"><label htmlFor="province">Provincia</label>
              <select id="province" required value={values.province} onChange={(event) => change('province', event.target.value)}
                disabled={busy} aria-invalid={fields.province ? true : undefined} aria-describedby={fields.province ? 'province-error' : undefined}>
                <option value="">Selecciona una provincia</option>
                {dominicanProvinces.map((province) => <option key={province} value={province}>{province}</option>)}
              </select>
              <FieldError id="province" error={fields.province} />
            </div>
            <AuthField {...fieldProps('locality')} label="Municipio o sector (opcional)" autoComplete="address-level2" maxLength={160} />
          </div>
          <AuthField {...fieldProps('publicPhone')} label="Teléfono público (opcional)" type="tel" autoComplete="tel-national"
            help="Aparecerá en tu perfil para llamadas cuando aprueben la finca." placeholder="809-555-0100"
            onChange={(event) => change('publicPhone', formatDominicanPhone(event.target.value))} />
          <p className="notice">Tu perfil permanecerá privado hasta que un administrador lo apruebe.</p>
        </>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="registration-actions">
          <PixelButton type="button" icon="previous" variant="secondary" disabled={busy}
            onClick={() => go(step === 'Datos' ? 'Rol' : 'Datos', step === 'Datos' ? `role-${role}` : 'registration-title')}>Atrás</PixelButton>
          <PixelButton type="submit" icon={role === 'producer' && step === 'Datos' ? 'next' : 'register'}
            pixelState={busy ? 'pending' : 'idle'} disabled={busy} className="auth-stable-button">
            {role === 'producer' && step === 'Datos' ? 'Siguiente' : 'Crear cuenta'}
          </PixelButton>
        </div>
      </form>
    </section>}
    {step !== 'Listo' && <p className="auth-switch">¿Ya tienes una cuenta? <PixelLink icon="login" href={loginHref}>Inicia sesión</PixelLink></p>}
  </div>;
}
