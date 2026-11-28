'use client';

import { useState, type FormEvent } from 'react';
import {
  deliveryLabels,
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

  function change(option: DeliveryOption) {
    setSaved(false);
    setOptions((items) => items.map((item) => (item.id === option.id ? option : item)));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !session) return;
    setFailure('');
    const parsed = deliverySettingsInputSchema.safeParse({ options });
    if (!parsed.success) {
      setFailure('Revisa las zonas y las tarifas. Usa hasta dos decimales para el costo.');
      return;
    }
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
    <form onSubmit={(event) => void submit(event)}>
      <p>
        Las tarifas por libra se ofrecen cuando todos los productos del pedido se venden por peso.
      </p>
      {options.map((option) => (
        <fieldset key={option.id} disabled={busy} className="account-card">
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
              onChange={(event) => change({ ...option, place: event.target.value })}
            />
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
                  onChange={(event) => change({ ...option, rate: event.target.value })}
                />
              </div>
            </>
          )}
          <PixelButton
            icon="remove-product"
            type="button"
            variant="danger-outline"
            disabled={options.length === 1}
            onClick={() => {
              setSaved(false);
              setOptions((items) => items.filter((item) => item.id !== option.id));
            }}
          >
            Quitar modalidad
          </PixelButton>
        </fieldset>
      ))}
      <div className="workspace-actions">
        <PixelButton
          icon="next"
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
    <section className="account-card">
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
