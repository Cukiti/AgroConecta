'use client';
import { formatMoney } from './format';

import { useEffect, useRef, useState } from 'react';
import {
  presentationCount,
  checkoutInputSchema,
  deliveryLabels,
  checkoutQuoteSchema,
  checkoutResultSchema,
  stockReservationSchema,
  type StockReservation,
  type CheckoutInput,
  type DirectItem,
  type CheckoutResult,
} from '@agroconecta/contracts';
import { apiRequest, ApiError, useAuth } from './auth-provider';
import { touchCart } from './cart-cue';
import { PixelButton, PixelLink } from './pixel-controls';
import { ScreenLead } from './screen-lead';
import { useRemote } from './workspace-access';

const messages: Record<string, string> = {
  CHECKOUT_EMPTY: 'Ya no tienes productos de este productor en el carrito.',
  CHECKOUT_RESERVATION_EXPIRED: 'Esta reserva terminó. Actualiza el resumen para volver a reservar.',
  CHECKOUT_CHANGED:
    'Cambió el precio o el contenido del carrito. Actualiza el resumen y revísalo antes de confirmar.',
  CHECKOUT_STOCK: 'Cambió el inventario. Vuelve al carrito y corrige las cantidades.',
  CHECKOUT_UNAVAILABLE: 'Un producto dejó de estar disponible. Vuelve al carrito para retirarlo.',
  CHECKOUT_DELIVERY: 'La modalidad elegida ya no está disponible para este carrito.',
  IDEMPOTENCY_CONFLICT:
    'El intento ya se usó con otros datos. Actualiza el resumen antes de continuar.',
};

function readAttempt(key: string, producerId: string): CheckoutInput | null {
  try {
    const result = checkoutInputSchema.safeParse(JSON.parse(sessionStorage.getItem(key) ?? 'null'));
    return result.success && result.data.producerId === producerId ? result.data : null;
  } catch {
    return null;
  }
}

export function CheckoutWorkspace({ producerId, directItem }: { producerId: string; directItem?: DirectItem }) {
  const { session } = useAuth();
  const scope = directItem ? `:${directItem.productId}:${directItem.quantity}` : '';
  const storageKey = `agroconecta:checkout:${session?.data.id}:${producerId}${scope}`;
  const [attempt, setAttempt] = useState(() => readAttempt(storageKey, producerId));
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requiresReview, setRequiresReview] = useState(false);
  const [deliveryId, setDeliveryId] = useState('');
  const [address, setAddress] = useState('');
  const [localHold, setLocalHold] = useState<{ version: string; hold: StockReservation | null } | null>(null);
  const [expiredId, setExpiredId] = useState('');
  const lock = useRef(false);
  const query = new URLSearchParams(directItem);
  if (deliveryId) query.set('deliveryOptionId', deliveryId);
  const quote = useRemote(
    `/customer/checkout/${producerId}?${query}`,
    checkoutQuoteSchema,
    undefined,
    false,
  );
  const summary = quote.data?.data;
  const delivery = summary?.delivery ?? summary?.deliveryOptions?.[0];
  const hold = localHold && localHold.version === summary?.summaryVersion ? localHold.hold : summary?.reservation;
  const held = hold && hold.id !== expiredId;
  useEffect(() => {
    if (!hold) return;
    const timer = window.setTimeout(() => setExpiredId(hold.id), hold.remainingMs);
    return () => window.clearTimeout(timer);
  }, [hold]);

  async function reserve() {
    if (lock.current || !session || !summary) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const reply = await apiRequest(`/customer/checkout/${producerId}/reservation`, {
        summaryVersion: summary.summaryVersion, directItem,
        ...(delivery?.id ? { deliveryOptionId: delivery.id } : {}),
      }, session.meta.csrfToken);
      setLocalHold({ version: summary.summaryVersion, hold: stockReservationSchema.parse(reply.data) });
    } catch (failure) {
      setError(failure instanceof ApiError && messages[failure.code] || 'No pudimos reservar los productos. Inténtalo de nuevo.');
      setRequiresReview(failure instanceof ApiError && !!messages[failure.code]);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function saveAttempt(input: CheckoutInput | null) {
    setAttempt(input);
    try {
      if (input) sessionStorage.setItem(storageKey, JSON.stringify(input));
      else sessionStorage.removeItem(storageKey);
    } catch {
      /* Storage is optional. The current screen can still retry. */
    }
  }

  async function submit(input: CheckoutInput) {
    if (lock.current || !session) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setResult(null);
    saveAttempt(input);
    try {
      const response = checkoutResultSchema.parse(
        await apiRequest('/customer/checkout', input, session.meta.csrfToken),
      );
      setResult(response.data);
      setLocalHold({ version: input.summaryVersion, hold: null });
      if (response.data.outcome === 'approved') touchCart();
      saveAttempt(null);
    } catch (failure) {
      if (failure instanceof ApiError && failure.code === 'CHECKOUT_STOCK' && failure.available) {
        setError(`Quedan ${failure.available}. No se confirmó el pedido.`);
        setRequiresReview(true);
        saveAttempt(null);
      } else if (failure instanceof ApiError && messages[failure.code]) {
        setError(messages[failure.code]);
        setRequiresReview(true);
        saveAttempt(null);
      } else {
        setError(
          'Todavía no pudimos confirmar el pago. Revisa tu conexión y usa el botón para consultar este mismo pago.',
        );
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function simulate(paymentAction: CheckoutInput['paymentAction']) {
    if (!summary || !held || requiresReview || attempt) return;
    void submit({
      producerId,
      paymentAction,
      reservationId: hold.id,
      directItem,
      summaryVersion: summary.summaryVersion,
      idempotencyKey: crypto.randomUUID(),
      ...(delivery?.id ? { deliveryOptionId: delivery.id } : {}),
      ...(summary.fulfillment !== 'pickup' ? { deliveryAddress: address.trim() } : {}),
    });
  }

  return (
    <>
      <ScreenLead title="Confirmar compra" />
      <p className="notice">Pago simulado · no se realizará ningún cobro.</p>
      <PixelLink icon="previous" href={directItem ? `/productos/${directItem.productId}?quantity=${encodeURIComponent(directItem.quantity)}` : '/carrito'}>
        {directItem ? 'Volver al producto' : 'Volver al carrito'}
      </PixelLink>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {result?.outcome === 'approved' ? (
        <section className="account-card">
          <h2>Pedido de demostración creado</h2>
          <p>
            <strong>{formatMoney(result.total)}</strong>
          </p>
          <PixelLink icon="view" className="button" href={`/cuenta/pedidos/${result.orderId}`}>
            Ver mi pedido
          </PixelLink>
        </section>
      ) : attempt ? (
        <section className="account-card">
          <h2>Confirmación en curso</h2>
          <p role="status">
            {busy ? 'Comprobando pago simulado…' : 'Hay un intento pendiente de comprobar.'}
          </p>
          <PixelButton icon="refresh" disabled={busy} onClick={() => void submit(attempt)}>
            Reintentar confirmación
          </PixelButton>
        </section>
      ) : (
        <>
          {result?.outcome === 'declined' && (
            <p role="status">{directItem ? 'Pago simulado rechazado. Puedes volver a intentarlo.' : 'Pago simulado rechazado. Los productos siguen en tu carrito.'}</p>
          )}
          {quote.error ? (
            <p role="alert">
              {quote.code === 'CHECKOUT_STOCK' && quote.available
                ? `Quedan ${quote.available}. No se confirmó el pedido.`
                : (quote.code && messages[quote.code]) || quote.error}
            </p>
          ) : !summary ? (
            <p role="status">Consultando resumen…</p>
          ) : (
            <section className="account-card">
              <h2>{summary.businessName}</h2>
              <ul>
                {summary.lines.map((line) => (
                  <li key={line.productId}>
                    <strong>{line.name}</strong> ·{' '}
                    {line.presentation
                      ? `${presentationCount(line.quantity, line.presentation)} · ${formatMoney(line.subtotal)}`
                      : `${line.quantity} ${line.unit.label} × ${formatMoney(line.unitPrice)} = ${formatMoney(line.subtotal)}`}
                  </li>
                ))}
              </ul>
              <p>Subtotal: {formatMoney(summary.subtotal)}</p>
              {summary.deliveryOptions && summary.deliveryOptions.length > 1 && (
                <div className="field">
                  <label htmlFor="checkout-delivery">Modalidad de entrega</label>
                  <select id="checkout-delivery" disabled={busy} value={delivery?.id ?? ''} onChange={(event) => {
                    setLocalHold(null);
                    setDeliveryId(event.target.value);
                    setRequiresReview(false);
                    setError('');
                  }}>
                    {summary.deliveryOptions.map((option) => (
                      <option key={option.id ?? 'pickup'} value={option.id ?? ''}>
                        {deliveryLabels[option.mode]} · {option.place} · {formatMoney(option.cost)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <p>{deliveryLabels[summary.fulfillment]}: {formatMoney(delivery?.cost ?? summary.pickupCost)}</p>
              {delivery && <p>{summary.fulfillment === 'pickup' ? 'Punto de retiro' : 'Zona'}: {delivery.place}</p>}
              {summary.fulfillment !== 'pickup' && (
                <div className="field">
                  <label htmlFor="checkout-address">Dirección de entrega</label>
                  <textarea id="checkout-address" value={address} onChange={(event) => setAddress(event.target.value)} maxLength={300} required />
                </div>
              )}
              <p>
                <strong>Total: {formatMoney(summary.total)}</strong>
              </p>
              <div className="workspace-actions">
                {held ? (
                  <p role="status">Te guardamos estos productos hasta las{' '}
                    <time dateTime={hold.expiresAt}>{new Date(hold.expiresAt).toLocaleTimeString('es-DO', { timeZone: 'America/Santo_Domingo', hour: 'numeric', minute: '2-digit', second: '2-digit' })}</time>
                    {' '}(hora dominicana).
                  </p>
                ) : (
                  <>
                    {hold && <p role="status">Se venció la reserva. Puedes reservar otra vez si quedan existencias.</p>}
                    <PixelButton icon="confirm-state" className="button screen-save" aria-busy={busy} disabled={busy || requiresReview} onClick={() => void reserve()}>
                      Reservar por 15 minutos
                    </PixelButton>
                  </>
                )}
                {held && <>
                <PixelButton
                  icon="confirm-state"
                  className="button screen-save"
                  disabled={requiresReview || (summary.fulfillment !== 'pickup' && !address.trim())}
                  onClick={() => simulate('approve')}
                >
                  Simular pago aprobado
                </PixelButton>
                <PixelButton
                  icon="confirm-state"
                  className="secondary"
                  disabled={requiresReview || (summary.fulfillment !== 'pickup' && !address.trim())}
                  onClick={() => simulate('decline')}
                >
                  Simular pago rechazado
                </PixelButton>
                </>}
              </div>
            </section>
          )}
          {(requiresReview || quote.error) && (
            <PixelButton
              icon="refresh"
              className="secondary"
              onClick={() => {
                setError('');
                setRequiresReview(false);
                setLocalHold(null);
                if (deliveryId) setDeliveryId('');
                else quote.reload();
              }}
            >
              Actualizar resumen
            </PixelButton>
          )}
        </>
      )}
    </>
  );
}
