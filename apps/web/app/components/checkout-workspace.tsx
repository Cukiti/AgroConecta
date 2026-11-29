'use client';

import { useEffect, useRef, useState } from 'react';
import {
  checkoutInputSchema, checkoutQuoteSchema, checkoutResultSchema, deliveryLabels, dominicanProvinces,
  presentationCount, stockReservationSchema, type CheckoutInput, type CheckoutResult,
  type CheckoutSummary, type DirectItem, type StockReservation,
} from '@agroconecta/contracts';
import { apiRequest, ApiError, useAuth } from './auth-provider';
import { touchCart } from './cart-cue';
import { formatMoney } from './format';
import { PixelButton, PixelLink } from './pixel-controls';
import { PurchaseSteps } from './purchase-steps';
import { formatDominicanPhone } from '../lib/public-phone';
import { ScreenLead } from './screen-lead';
import { useRemote } from './workspace-access';

const messages: Record<string, string> = {
  CHECKOUT_EMPTY: 'Ya no tienes productos de esta finca en el carrito.',
  CHECKOUT_RESERVATION_EXPIRED: 'La reserva venció. Actualiza el resumen para volver a reservar.',
  CHECKOUT_CHANGED: 'Cambió el precio o el contenido. Actualiza el resumen y revísalo antes de confirmar.',
  CHECKOUT_STOCK: 'Cambió el inventario. Vuelve al carrito y corrige las cantidades.',
  CHECKOUT_UNAVAILABLE: 'Un producto dejó de estar disponible. Vuelve al carrito para retirarlo.',
  CHECKOUT_DELIVERY: 'La modalidad elegida ya no está disponible para este pedido.',
  IDEMPOTENCY_CONFLICT: 'El intento ya se usó con otros datos. Actualiza el resumen antes de continuar.',
};
const emptyDestination = { province: '', sector: '', reference: '', phone: '' };
const sumLabel = (summary: CheckoutSummary) => deliveryLabels[summary.fulfillment];

function readAttempt(key: string, producerId: string): CheckoutInput | null {
  try {
    const result = checkoutInputSchema.safeParse(JSON.parse(sessionStorage.getItem(key) ?? 'null'));
    return result.success && result.data.producerId === producerId ? result.data : null;
  } catch {
    return null;
  }
}

function PurchaseTotals({ summary, pending }: { summary: CheckoutSummary; pending: boolean }) {
  return (
    <aside className="purchase-summary" aria-label="Resumen del pedido">
      <h2>{summary.businessName}</h2>
      <ul className="checkout-lines">
        {summary.lines.map((line) => (
          <li key={line.productId}>
            <strong>{line.name}</strong>
            <span>{line.presentation ? presentationCount(line.quantity, line.presentation)
              : `${line.quantity} ${line.unit.label}`} × {formatMoney(line.unitPrice)}</span>
            <span className="checkout-line-subtotal">{formatMoney(line.subtotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="purchase-totals">
        <div><dt>Subtotal</dt><dd>{formatMoney(summary.subtotal)}</dd></div>
        <div><dt>{pending ? 'Retiro o entrega' : sumLabel(summary)}</dt>
          <dd>{pending ? 'Calculando…' : formatMoney(summary.delivery?.cost ?? summary.pickupCost)}</dd></div>
        <div className="purchase-total"><dt>Total</dt><dd>{pending ? '—' : formatMoney(summary.total)}</dd></div>
      </dl>
    </aside>
  );
}

export function CheckoutWorkspace({ producerId, directItem }: { producerId: string; directItem?: DirectItem }) {
  const { session } = useAuth();
  const scope = directItem ? `:${directItem.productId}:${directItem.quantity}` : '';
  const storageKey = `agroconecta:checkout:${session?.data.id}:${producerId}${scope}`;
  const [attempt, setAttempt] = useState(() => readAttempt(storageKey, producerId));
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [step, setStep] = useState<'delivery' | 'confirm'>(attempt ? 'confirm' : 'delivery');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requiresReview, setRequiresReview] = useState(false);
  const [deliveryId, setDeliveryId] = useState('');
  const [previousQuote, setPreviousQuote] = useState<CheckoutSummary & { deliveryOptions?: CheckoutSummary['delivery'][] }>();
  const [destination, setDestination] = useState(emptyDestination);
  const [localHold, setLocalHold] = useState<{ version: string; hold: StockReservation | null }>();
  const [counter, setCounter] = useState<{ hold: StockReservation; seconds: number }>();
  const lock = useRef(false);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const query = new URLSearchParams(directItem);
  if (deliveryId) query.set('deliveryOptionId', deliveryId);
  const quote = useRemote(`/customer/checkout/${producerId}?${query}`, checkoutQuoteSchema, undefined, false);
  const summary = quote.data?.data;
  const shown = summary ?? previousQuote;
  const options = shown?.deliveryOptions ?? (shown?.delivery ? [shown.delivery] : []);
  const delivery = summary?.delivery ?? options.find((option) => (option?.id ?? '') === deliveryId)
    ?? options[0];
  const pickup = (delivery?.mode ?? shown?.fulfillment) === 'pickup';
  const hold = localHold?.version === summary?.summaryVersion ? localHold?.hold : summary?.reservation;
  const seconds = counter?.hold === hold ? counter?.seconds ?? 0 : Math.ceil((hold?.remainingMs ?? 0) / 1000);
  const held = !!hold && seconds > 0;

  useEffect(() => {
    if (!hold || !hold.remainingMs) return;
    const deadline = performance.now() + hold.remainingMs;
    const timer = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
      setCounter((value) => value?.hold === hold && value.seconds === seconds ? value : { hold, seconds });
      if (!seconds) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, [hold]);

  function fail(failure: unknown, fallback: string) {
    const reason = failure instanceof ApiError ? messages[failure.code] : undefined;
    const stock = failure instanceof ApiError && failure.code === 'CHECKOUT_STOCK' && failure.available;
    setError(stock ? `Quedan ${stock}. No se confirmó el pedido.` : reason ?? fallback);
    setRequiresReview(Boolean(reason));
    return Boolean(reason);
  }

  async function reserve() {
    if (lock.current || !session || !summary || requiresReview) return;
    setError('');
    if (held) {
      setStep('confirm');
      requestAnimationFrame(() => reviewHeading.current?.focus());
      return;
    }
    lock.current = true;
    setBusy(true);
    setResult(null);
    try {
      const reply = await apiRequest(`/customer/checkout/${producerId}/reservation`, {
        summaryVersion: summary.summaryVersion, directItem,
        ...(delivery?.id ? { deliveryOptionId: delivery.id } : {}),
      }, session.meta.csrfToken);
      setLocalHold({ version: summary.summaryVersion, hold: stockReservationSchema.parse(reply.data) });
      setStep('confirm');
      requestAnimationFrame(() => reviewHeading.current?.focus());
    } catch (failure) {
      fail(failure, 'No pudimos reservar los productos. Inténtalo de nuevo.');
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
      /* The current screen can still retry when storage is unavailable. */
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
      const response = checkoutResultSchema.parse(await apiRequest('/customer/checkout', input, session.meta.csrfToken));
      setResult(response.data);
      setLocalHold({ version: input.summaryVersion, hold: null });
      if (response.data.outcome === 'approved') touchCart();
      saveAttempt(null);
      requestAnimationFrame(() => reviewHeading.current?.focus());
    } catch (failure) {
      const review = fail(failure, 'Todavía no pudimos confirmar el pedido. Reintenta para comprobar el mismo intento.');
      if (review) saveAttempt(null);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  const deliveryAddress = `${destination.sector.trim()}, ${destination.province}. ${destination.reference.trim()}. Tel. ${destination.phone}`;
  function confirm(paymentAction: CheckoutInput['paymentAction'] = 'approve') {
    if (!summary || !held || requiresReview || attempt) return;
    void submit({
      producerId, paymentAction, reservationId: hold.id, directItem,
      summaryVersion: summary.summaryVersion, idempotencyKey: crypto.randomUUID(),
      ...(delivery?.id ? { deliveryOptionId: delivery.id } : {}),
      ...(!pickup ? { deliveryAddress } : {}),
    });
  }

  function refresh() {
    setError('');
    setResult(null);
    setRequiresReview(false);
    setLocalHold(undefined);
    setPreviousQuote(undefined);
    setStep('delivery');
    if (deliveryId) setDeliveryId('');
    else quote.reload();
  }

  return (
    <>
      <ScreenLead title="Confirmar compra">
        {step === 'confirm' && held && !attempt && !result ? (
          <details className="purchase-demo">
            <summary>Modo demostración</summary>
            <PixelButton type="button" icon="reject" variant="ghost" disabled={busy || requiresReview}
              onClick={() => confirm('decline')}>Probar rechazo</PixelButton>
          </details>
        ) : <span className="purchase-demo">Modo demostración</span>}
      </ScreenLead>
      <PurchaseSteps current={step} />
      <PixelLink icon="previous" href={directItem ? `/productos/${directItem.productId}?quantity=${encodeURIComponent(directItem.quantity)}` : '/carrito'}>
        {directItem ? 'Volver al producto' : 'Volver al carrito'}
      </PixelLink>
      <div className="checkout-feedback">
        {error && <p role="alert" className="form-error">{error}</p>}
        {result?.outcome === 'declined' && <p role="status">
          {directItem ? 'No se confirmó el pedido. Puedes volver a intentarlo.'
            : 'No se confirmó el pedido. Los productos siguen en tu carrito.'}
        </p>}
      </div>
      {result?.outcome === 'approved' ? (
        <section className="checkout-success purchase-panel">
          <div className="checkout-sprout" aria-hidden="true"><i /><i /><i /><i /></div>
          <h2 tabIndex={-1} ref={reviewHeading}>Pedido confirmado</h2>
          <p>Número de pedido <strong className="checkout-order-number">{result.orderId}</strong></p>
          <p><strong>{formatMoney(result.total)}</strong></p>
          <p>La finca recibió tu pedido. Consulta su estado y habla con el productor para coordinar la entrega o el retiro.</p>
          <div className="workspace-actions">
            <PixelLink icon="view" variant="secondary" href={`/cuenta/pedidos/${result.orderId}`}>Ver mi pedido</PixelLink>
            <PixelLink icon="account" variant="primary" href={`/cuenta/mensajes/${result.orderId}`}>Escribir al productor</PixelLink>
          </div>
        </section>
      ) : attempt ? (
        <section className="purchase-panel">
          <h2>Confirmación en curso</h2>
          <p role="status">{busy ? 'Comprobando pedido…' : 'Hay un intento pendiente de comprobar.'}</p>
          <PixelButton icon="refresh" disabled={busy} onClick={() => void submit(attempt)}>Reintentar confirmación</PixelButton>
        </section>
      ) : quote.error ? (
        <div className="purchase-panel">
          <p role="alert" className="form-error">
            {quote.code === 'CHECKOUT_STOCK' && quote.available ? `Quedan ${quote.available}. No se confirmó el pedido.`
              : (quote.code && messages[quote.code]) || quote.error}
          </p>
          <PixelButton icon="refresh" onClick={refresh}>Actualizar resumen</PixelButton>
        </div>
      ) : !shown ? (
        <p role="status">Consultando resumen…</p>
      ) : (
        <div className="checkout-grid">
          <section className="purchase-panel checkout-stage">
            {step === 'delivery' ? (
              <form onSubmit={(event) => { event.preventDefault(); void reserve(); }}>
                <h2>Entrega</h2>
                <div className="field">
                  <label htmlFor="checkout-delivery">Modalidad de entrega</label>
                  <select id="checkout-delivery" disabled={busy} value={delivery?.id ?? ''}
                    onChange={(event) => {
                      setPreviousQuote(shown);
                      setLocalHold(undefined);
                      setDeliveryId(event.target.value);
                      setRequiresReview(false);
                      setError('');
                    }}>
                    {options.filter((option) => !!option).map((option) => (
                      <option key={option.id ?? 'pickup'} value={option.id ?? ''}>
                        {deliveryLabels[option.mode]}{options.length > 1 ? ` · ${option.place}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                {delivery && <p>{pickup ? 'Punto de retiro' : 'Zona de entrega'} · {delivery.place}</p>}
                {!pickup && <fieldset className="checkout-destination" disabled={busy}>
                  <legend>Datos de entrega</legend>
                  <label className="field">Provincia
                    <select value={destination.province} required onChange={(event) => setDestination({ ...destination, province: event.target.value })}>
                      <option value="">Selecciona una provincia</option>
                      {dominicanProvinces.map((province) => <option key={province}>{province}</option>)}
                    </select>
                  </label>
                  <label className="field">Municipio o sector
                    <input value={destination.sector} required pattern=".*\S.*" maxLength={65}
                      onChange={(event) => setDestination({ ...destination, sector: event.target.value })} />
                  </label>
                  <label className="field checkout-reference">Referencia
                    <textarea required maxLength={145} placeholder="Frente al colmado…"
                      value={destination.reference} onChange={(event) => {
                        event.currentTarget.setCustomValidity(event.target.value.trim() ? '' : 'Escribe una referencia para la entrega.');
                        setDestination({ ...destination, reference: event.target.value });
                      }} />
                  </label>
                  <label className="field">Teléfono
                    <input type="tel" autoComplete="tel-national" required inputMode="tel"
                      pattern="8(?:09|29|49)-[0-9]{3}-[0-9]{4}" placeholder="809-555-0123"
                      value={destination.phone} onChange={(event) => setDestination({ ...destination, phone: formatDominicanPhone(event.target.value) })} />
                  </label>
                </fieldset>}
                <p className="checkout-reservation-note">Al continuar, guardamos tus productos por 15 minutos. Si no confirmas a tiempo, las existencias vuelven al mercado.</p>
                <PixelButton type="submit" icon="next" disabled={busy || requiresReview || !summary}
                  aria-busy={busy || !summary}>Continuar a confirmar</PixelButton>
              </form>
            ) : (
              <>
                <h2 tabIndex={-1} ref={reviewHeading}>Confirma tu pedido</h2>
                <div className="checkout-review-delivery">
                  <p><strong>{sumLabel(shown)}</strong>{delivery ? ` · ${delivery.place}` : ''}</p>
                  {!pickup && <p>{deliveryAddress}</p>}
                  <PixelButton icon="edit" variant="ghost" disabled={busy} onClick={() => setStep('delivery')}>Cambiar entrega</PixelButton>
                </div>
                <div className="checkout-reservation">
                  {held ? <>
                    <span>Tiempo restante de la reserva</span>
                    <strong role="timer" aria-label="Tiempo restante de la reserva" data-expires-at={hold.expiresAt}>
                      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
                    </strong>
                    <p>Si el contador llega a cero, los productos vuelven al mercado.</p>
                  </> : <p role="status">{hold ? 'La reserva venció. Puedes volver a reservar si quedan existencias.'
                    : 'Puedes reservar de nuevo para confirmar tu pedido.'}</p>}
                </div>
                <p className="checkout-mobile-total"><strong>Total · {formatMoney(shown.total)}</strong></p>
                {held ? <PixelButton icon="confirm-state" disabled={busy || requiresReview} onClick={() => confirm()}>
                  Reservar y confirmar pedido
                </PixelButton> : <PixelButton icon="refresh" disabled={busy || requiresReview} aria-busy={busy}
                  onClick={() => void reserve()}>Volver a reservar</PixelButton>}
              </>
            )}
            {requiresReview && <PixelButton icon="refresh" variant="secondary" onClick={refresh}>Actualizar resumen</PixelButton>}
          </section>
          <PurchaseTotals summary={shown} pending={!summary} />
        </div>
      )}
    </>
  );
}
