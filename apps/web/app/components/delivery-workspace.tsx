'use client';

import { useState, type FormEvent } from 'react';
import {
  deliveryLabels,
  deliveryPriceSchema,
  deliverySettingsInputSchema,
  deliverySettingsSchema,
  type DeliveryOption,
} from '@agroconecta/contracts';
import { apiRequest, useAuth } from './auth-provider';
import { PixelButton, PixelLink } from './pixel-controls';
import { useRemote, WorkspaceAccess } from './workspace-access';

function DeliveryEditor({ initial }: { initial: DeliveryOption[] }) {
  const { session } = useAuth();
  const [options, setOptions] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const [saved, setSaved] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});

  function change(option: DeliveryOption) {
    setSaved(false);
    setOptions((items) => items.map((item) => (item.id === option.id ? option : item)));
    setFields((current) => {
      const next = { ...current };
      if (option.place.trim()) delete next[`place-${option.id}`];
      if (option.mode === 'pickup' || deliveryPriceSchema.safeParse(option.rate).success)
        delete next[`rate-${option.id}`];
      return next;
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !session) return;
    setFailure('');
    const parsed = deliverySettingsInputSchema.safeParse({ options });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const option = options[Number(issue.path[1])];
        if (!option) continue;
        const kind = issue.path[2];
        if (kind === 'place') next[`place-${option.id}`] = option.mode === 'pickup'
          ? 'Escribe el punto de retiro.' : 'Escribe la zona de entrega.';
        if (kind === 'rate') next[`rate-${option.id}`] = 'Indica una tarifa desde RD$0 con hasta dos decimales.';
      }
      setFields(next);
      if (Object.keys(next).length) {
        requestAnimationFrame(() => document.getElementById(Object.keys(next)[0])?.focus());
      } else setFailure('Revisa las modalidades antes de guardar.');
      return;
    }
    setFields({});
    setBusy(true);
    try {
      const result = deliverySettingsSchema.parse(
        await apiRequest('/producer/delivery', parsed.data, session.meta.csrfToken, 'PUT'),
      );
      setOptions(result.data.options);
      setSaved(true);
    } catch {
      setFailure('No pudimos guardar las modalidades de entrega.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="producer-delivery" onSubmit={(event) => void submit(event)} noValidate>
      <p>
        Las tarifas por libra se ofrecen cuando todos los productos del pedido se venden por peso.
      </p>
      {options.map((option) => (
        <fieldset key={option.id} disabled={busy} className="producer-panel delivery-option">
          <legend>{deliveryLabels[option.mode]}</legend>
          <div className="field">
            <label htmlFor={`mode-${option.id}`}>Modalidad</label>
            <select
              id={`mode-${option.id}`}
              value={option.mode}
              onChange={(event) => {
                const mode = event.target.value as DeliveryOption['mode'];
                const base = { id: option.id, place: option.place };
                change(
                  mode === 'pickup'
                    ? { ...base, mode }
                    : {
                        ...base,
                        mode,
                        rateType: option.mode === 'pickup' ? 'zone' : option.rateType,
                        rate: option.mode === 'pickup' ? '0.00' : option.rate,
                      },
                );
              }}
            >
              {Object.entries(deliveryLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`place-${option.id}`}>
              {option.mode === 'pickup' ? 'Punto de retiro' : 'Zona de entrega'}
            </label>
            <input
              id={`place-${option.id}`}
              value={option.place}
              required
              maxLength={300}
              aria-invalid={!!fields[`place-${option.id}`]}
              aria-describedby={fields[`place-${option.id}`] ? `place-${option.id}-error` : undefined}
              onChange={(event) => change({ ...option, place: event.target.value })}
            />
            {fields[`place-${option.id}`] && <p id={`place-${option.id}-error`} className="field-error" role="alert">
              {fields[`place-${option.id}`]}
            </p>}
          </div>
          {option.mode !== 'pickup' && (
            <>
              <div className="field">
                <label htmlFor={`rate-type-${option.id}`}>Tipo de tarifa</label>
                <select
                  id={`rate-type-${option.id}`}
                  value={option.rateType}
                  onChange={(event) =>
                    change({
                      ...option,
                      rateType: event.target.value === 'pound' ? 'pound' : 'zone',
                    })
                  }
                >
                  <option value="zone">Fija por zona</option>
                  <option value="pound">Por libra</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor={`rate-${option.id}`}>Tarifa (RD$)</label>
                <input
                  id={`rate-${option.id}`}
                  inputMode="decimal"
                  required
                  value={option.rate}
                  maxLength={13}
                  aria-invalid={!!fields[`rate-${option.id}`]}
                  aria-describedby={fields[`rate-${option.id}`] ? `rate-${option.id}-error` : undefined}
                  onChange={(event) => change({ ...option, rate: event.target.value })}
                />
                {fields[`rate-${option.id}`] && <p id={`rate-${option.id}-error`} className="field-error" role="alert">
                  {fields[`rate-${option.id}`]}
                </p>}
              </div>
            </>
          )}
          {options.length > 1 && <PixelButton
            icon="remove-product"
            type="button"
            variant="danger-outline"
            onClick={() => {
              setSaved(false);
              setOptions((items) => items.filter((item) => item.id !== option.id));
              setFields((current) => {
                const next = { ...current };
                delete next[`rate-${option.id}`];
                delete next[`place-${option.id}`];
                return next;
              });
            }}
          >
            Quitar modalidad
          </PixelButton>}
        </fieldset>
      ))}
      <div className="workspace-actions producer-actions">
        <PixelButton
          icon="add-product"
          type="button"
          variant="secondary"
          disabled={busy || options.length >= 20}
          onClick={() => {
            setSaved(false);
            setOptions([
              ...options,
              {
                id: crypto.randomUUID(),
                mode: 'own_delivery',
                place: '',
                rateType: 'zone',
                rate: '',
              },
            ]);
          }}
        >
          Añadir modalidad
        </PixelButton>
        <PixelButton icon="save" type="submit" disabled={busy}>
          Guardar modalidades
        </PixelButton>
      </div>
      {failure && <p role="alert">{failure}</p>}
      {saved && <p role="status">Modalidades guardadas.</p>}
    </form>
  );
}

function DeliverySettings() {
  const { data, error, reload } = useRemote('/producer/delivery', deliverySettingsSchema);
  return (
    <section>
      <h1>Entregas y retiro</h1>
      <PixelLink icon="previous" href="/productor">
        Volver al panel
      </PixelLink>
      {error ? (
        <p role="alert">
          {error}{' '}
          <PixelButton icon="refresh" onClick={reload}>
            Reintentar
          </PixelButton>
        </p>
      ) : data ? (
        <DeliveryEditor initial={data.data.options} />
      ) : (
        <p role="status">Cargando modalidades…</p>
      )}
    </section>
  );
}

export function DeliveryWorkspace() {
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <WorkspaceAccess role="producer">
        <DeliverySettings />
      </WorkspaceAccess>
    </main>
  );
}
