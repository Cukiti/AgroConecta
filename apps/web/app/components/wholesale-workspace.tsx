'use client';
import { formatMoney } from './format';

import { useState, type FormEvent } from 'react';
import {
  wholesaleOfferSchema,
  wholesaleQuoteSchema,
  wholesaleQuotesSchema,
  wholesaleRequestSchema,
  z,
  type ProductSummary,
} from '@agroconecta/contracts';
import { apiRequest, ApiError, useAuth } from './auth-provider';
import { PixelButton, PixelLink } from './pixel-controls';
import { EmptyState } from './ui';
import { useRemote, WorkspaceAccess } from './workspace-access';

const detailSchema = z.object({ data: wholesaleQuoteSchema });
const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Santo_Domingo' });
type Quote = z.output<typeof wholesaleQuoteSchema>;

export function RequestWholesale({ product }: { product: ProductSummary }) {
  const { session } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  if (session?.data.role !== 'client') return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !session) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const parsed = wholesaleRequestSchema.safeParse({
      productId: product.id,
      quantity: String(data.get('quantity') ?? '').trim(),
      note: String(data.get('note') ?? ''),
    });
    setError('');
    if (
      !parsed.success ||
      (product.unit.quantityScale === 0 && parsed.data.quantity.includes('.'))
    ) {
      setError('Indica una cantidad válida para esta presentación.');
      return;
    }
    setBusy(true);
    try {
      const response = detailSchema.parse(
        await apiRequest('/wholesale-quotes', parsed.data, session.meta.csrfToken),
      );
      setSent(response.data.id);
      form.reset();
    } catch (failure) {
      setError(
        failure instanceof ApiError && failure.status === 409
          ? 'Ya tienes una cotización pendiente de este producto.'
          : 'No pudimos enviar la solicitud. Comprueba el producto e inténtalo de nuevo.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <details id="cotizacion">
      <summary>Solicitar cotización por volumen</summary>
      {sent ? (
        <p role="status">
          Solicitud enviada.{' '}
          <PixelLink icon="view" href={`/cotizaciones?solicitud=${sent}`}>
            Ver cotización
          </PixelLink>
        </p>
      ) : (
        <form onSubmit={(event) => void submit(event)}>
          <div className="field">
            <label htmlFor="quote-quantity">Cantidad a cotizar ({product.unit.label})</label>
            <input
              id="quote-quantity"
              name="quantity"
              inputMode={product.unit.quantityScale === 0 ? 'numeric' : 'decimal'}
              maxLength={15}
              required
              disabled={busy}
            />
          </div>
          <div className="field">
            <label htmlFor="quote-note">Detalles para el productor (opcional)</label>
            <textarea id="quote-note" name="note" maxLength={500} disabled={busy} />
          </div>
          <PixelButton icon="edit" disabled={busy}>
            Enviar solicitud
          </PixelButton>
          {error && (
            <p role="alert">
              {error}{' '}
              <PixelLink icon="view" href="/cotizaciones">
                Mis cotizaciones
              </PixelLink>
            </p>
          )}
        </form>
      )}
    </details>
  );
}

function QuoteCard({ quote, onChange }: { quote: Quote; onChange: () => void }) {
  const { session } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const producer = session?.data.role === 'producer';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || busy) return;
    const fields = new FormData(event.currentTarget);
    const parsed = wholesaleOfferSchema.safeParse(Object.fromEntries(fields));
    setError('');
    if (!parsed.success) {
      setError('Indica un precio válido y una fecha de entrega.');
      return;
    }
    setBusy(true);
    try {
      await apiRequest(
        `/wholesale-quotes/${quote.id}`,
        parsed.data,
        session.meta.csrfToken,
        'PATCH',
      );
      onChange();
    } catch {
      setError(
        'No se guardó la respuesta. Revisa el precio y que la fecha sea de hoy en adelante.',
      );
      onChange();
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="account-card">
      <h2>{quote.productName}</h2>
      <p>
        {producer ? quote.customerName : quote.businessName} · {quote.quantity} {quote.unit}
      </p>
      {quote.note && <p>{quote.note}</p>}
      {quote.offer ? (
        <>
          <p>
            <strong>Precio ofrecido: {formatMoney(quote.offer.total)}</strong>
          </p>
          <p>
            Fecha de entrega:{' '}
            <time dateTime={quote.offer.deliveryDate}>{quote.offer.deliveryDate}</time>
          </p>
          {quote.offer.note && <p>{quote.offer.note}</p>}
        </>
      ) : (
        <p>Pendiente de respuesta</p>
      )}
      {!quote.offer && producer && session?.data.producerStatus === 'approved' && (
        <form onSubmit={(event) => void submit(event)}>
          <div className="field">
            <label htmlFor={`total-${quote.id}`}>Precio total ofrecido (RD$)</label>
            <input
              id={`total-${quote.id}`}
              name="total"
              inputMode="decimal"
              maxLength={13}
              required
              disabled={busy}
            />
          </div>
          <div className="field">
            <label htmlFor={`date-${quote.id}`}>Fecha de entrega</label>
            <input
              id={`date-${quote.id}`}
              name="deliveryDate"
              type="date"
              min={localDate.format(new Date())}
              required
              disabled={busy}
            />
          </div>
          <div className="field">
            <label htmlFor={`note-${quote.id}`}>Detalles de la oferta (opcional)</label>
            <textarea id={`note-${quote.id}`} name="note" maxLength={500} disabled={busy} />
          </div>
          <PixelButton icon="edit" disabled={busy}>
            Enviar cotización
          </PixelButton>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
    </article>
  );
}

function QuotesList() {
  const [page, setPage] = useState(1);
  const { data, error, reload } = useRemote(
    `/wholesale-quotes?page=${page}`,
    wholesaleQuotesSchema,
    12_000,
  );
  if (error)
    return (
      <p role="alert">
        {error}{' '}
        <PixelButton icon="refresh" onClick={reload}>
          Reintentar
        </PixelButton>
      </p>
    );
  if (!data) return <p role="status">Cargando cotizaciones…</p>;
  if (!data.data.length) return <EmptyState title="Aún no hay cotizaciones">
    <p>Aquí verás las solicitudes de compra por volumen de colmados y mayoristas.</p>
  </EmptyState>;
  return (
    <>
      {data.data.map((quote) => (
        <QuoteCard key={quote.id} quote={quote} onChange={reload} />
      ))}
      {data.meta.totalPages > 1 && (
        <nav className="workspace-actions" aria-label="Paginación">
          <PixelButton icon="previous" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Anterior
          </PixelButton>
          <span>
            Página {page} de {data.meta.totalPages}
          </span>
          <PixelButton
            icon="next"
            disabled={page >= data.meta.totalPages}
            onClick={() => setPage(page + 1)}
          >
            Siguiente
          </PixelButton>
        </nav>
      )}
    </>
  );
}

function QuoteDetail({ id, base }: { id: string; base: string }) {
  const { data, error, reload } = useRemote(`/wholesale-quotes/${id}`, detailSchema, 12_000);
  return (
    <>
      <PixelLink icon="previous" href={base}>
        Ver todas las cotizaciones
      </PixelLink>
      {error ? (
        <p role="alert">
          Cotización no disponible.{' '}
          <PixelButton icon="refresh" onClick={reload}>
            Reintentar
          </PixelButton>
        </p>
      ) : data ? (
        <QuoteCard quote={data.data} onChange={reload} />
      ) : (
        <p role="status">Cargando cotización…</p>
      )}
    </>
  );
}

export function WholesaleWorkspace({ id, producerOnly = false }: { id?: string; producerOnly?: boolean }) {
  const { session } = useAuth();
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <WorkspaceAccess role={producerOnly || session?.data.role === 'producer' ? 'producer' : 'client'}>
        <h1>Cotizaciones por volumen</h1>
        {id ? <QuoteDetail key={id} id={id} base={producerOnly ? '/productor/cotizaciones' : '/cotizaciones'} /> : <QuotesList />}
      </WorkspaceAccess>
    </main>
  );
}
