'use client';

import { useRef, useState } from 'react';
import {
  checkoutInputSchema,
  checkoutQuoteSchema,
  checkoutResultSchema,
  presentationMoney,
  type CheckoutInput,
  type CheckoutResult,
} from '@agroconecta/contracts';
import { apiRequest, ApiError, useAuth } from './auth-provider';
import { PixelButton, PixelLink } from './pixel-controls';
import { ScreenLead } from './screen-lead';
import { useRemote } from './workspace-access';

const messages: Record<string, string> = {
  CHECKOUT_EMPTY: 'Ya no tienes productos de este productor en el carrito.',
  CHECKOUT_CHANGED:
    'Cambió el precio o el contenido del carrito. Actualiza el resumen y revísalo antes de confirmar.',
  CHECKOUT_STOCK: 'Cambió el inventario. Vuelve al carrito y corrige las cantidades.',
  CHECKOUT_UNAVAILABLE: 'Un producto dejó de estar disponible. Vuelve al carrito para retirarlo.',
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

export function CheckoutWorkspace({ producerId }: { producerId: string }) {
  const { session } = useAuth();
  const storageKey = `agroconecta:checkout:${session?.data.id}:${producerId}`;
  const [attempt, setAttempt] = useState(() => readAttempt(storageKey, producerId));
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requiresReview, setRequiresReview] = useState(false);
  const lock = useRef(false);
  const quote = useRemote(`/customer/checkout/${producerId}`, checkoutQuoteSchema);
  const summary = quote.data?.data;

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
          'No pudimos comprobar el resultado. Comprueba tu sesión o conexión y reintenta el mismo intento.',
        );
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function simulate(paymentAction: CheckoutInput['paymentAction']) {
    if (!summary || requiresReview || attempt) return;
    void submit({
      producerId,
      paymentAction,
      summaryVersion: summary.summaryVersion,
      idempotencyKey: crypto.randomUUID(),
    });
  }

  return (
    <>
      <ScreenLead
        title="Confirmar compra"
        lead="Revisa el total y pulsa el botón verde. El pago es simulado: no se realiza ningún cobro."
      />
      <p className="notice">Pago simulado · no se realizará ningún cobro.</p>
      <PixelLink icon="previous" href="/carrito">
        Volver al carrito
      </PixelLink>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {result?.outcome === 'approved' ? (
        <section className="account-card">
          <h2>Pedido de demostración creado</h2>
          <p style={{ overflowWrap: 'anywhere' }}>Número de pedido: {result.orderId}</p>
          <p>Total simulado: DOP {result.total}.</p>
          <p>El retiro se coordina con el productor.</p>
          <PixelLink icon="view" href={`/cuenta/pedidos/${result.orderId}`}>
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
            <p role="status">Pago simulado rechazado. Los productos siguen en tu carrito.</p>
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
                      ? presentationMoney(line.quantity, line.presentation, line.subtotal)
                      : `${line.quantity} ${line.unit.label} × DOP ${line.unitPrice} = DOP ${line.subtotal}`}
                  </li>
                ))}
              </ul>
              <p>Subtotal: DOP {summary.subtotal}</p>
              <p>Retiro coordinado con el productor: DOP {summary.pickupCost}</p>
              <p>
                <strong>Total: DOP {summary.total}</strong>
              </p>
              <div className="workspace-actions">
                <PixelButton
                  icon="confirm-state"
                  className="button screen-save"
                  disabled={requiresReview}
                  onClick={() => simulate('approve')}
                >
                  Simular pago aprobado
                </PixelButton>
                <PixelButton
                  icon="confirm-state"
                  className="secondary"
                  disabled={requiresReview}
                  onClick={() => simulate('decline')}
                >
                  Simular pago rechazado
                </PixelButton>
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
                quote.reload();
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
