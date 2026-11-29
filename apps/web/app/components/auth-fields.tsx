'use client';

import { useState, type ComponentProps } from 'react';
import { PixelButton } from './pixel-controls';
import { PixelIcon } from './pixel-icon';

export function AuthField({ id, label, error, help, ...props }: ComponentProps<'input'> & {
  id: string; label: string; error?: string; help?: string;
}) {
  return <div className="field auth-field">
    <label htmlFor={id}>{label}</label>
    <input id={id} name={id} {...props} aria-invalid={error ? true : undefined}
      aria-describedby={[help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined} />
    {help && <small id={`${id}-help`}>{help}</small>}
    <FieldError id={id} error={error} />
  </div>;
}

export function FieldError({ id, error }: { id: string; error?: string }) {
  return <span className="auth-field-message" id={`${id}-error`} aria-live="polite">{error}</span>;
}

export function PasswordField({ id = 'password', label = 'Contraseña', purpose, value, onChange, error, disabled, strength = false }: {
  id?: string; label?: string; purpose: 'new-password' | 'current-password'; value: string;
  onChange: (value: string) => void; error?: string; disabled?: boolean; strength?: boolean;
}) {
  const [shown, setShown] = useState(false);
  const level = !value ? 0 : value.length < 15 ? 1 : value.length >= 24 ? 4 : /[^\p{L}\p{N}]/u.test(value) ? 3 : 2;
  const levels = ['Sin evaluar', 'Demasiado corta', 'Adecuada', 'Buena', 'Fuerte'];
  return <div className="field auth-field">
    <div className="field-heading">
      <label htmlFor={id}>{label}</label>
      <PixelButton icon="password" type="button" variant="ghost" size="sm" aria-pressed={shown} aria-controls={id}
        disabled={disabled} onClick={() => setShown((current) => !current)}>
        {shown ? 'Ocultar' : 'Mostrar'} {label.toLocaleLowerCase('es-DO')}
      </PixelButton>
    </div>
    <input id={id} name={id} value={value} onChange={(event) => onChange(event.target.value)}
      type={shown ? 'text' : 'password'} autoComplete={purpose} maxLength={128} required disabled={disabled}
      aria-invalid={error ? true : undefined}
      aria-describedby={[strength && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined} />
    {strength && <>
      <small id={`${id}-help`}>Usa entre 15 y 128 caracteres. Puedes escribir una frase con espacios.</small>
      <div className="auth-strength" data-level={level}>
        <meter min={0} max={4} value={level} aria-label="Fortaleza de la contraseña" aria-valuetext={levels[level]} />
        <span>{levels[level]}</span>
      </div>
    </>}
    <FieldError id={id} error={error} />
  </div>;
}

export function AuthSprout() {
  return <div className="auth-sprout" aria-hidden="true"><PixelIcon name="brand-tree" state="success" /></div>;
}
