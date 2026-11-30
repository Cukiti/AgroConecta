'use client';
import { formatMoney } from './format';
import { confirmAction } from './confirm-action';
import { EmptyState, StatusChip } from './ui';

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import {
  presentationCount,
  nextOrderStatus,
  orderDetailSchema,
  orderListSchema,
  orderMessageListSchema,
  inboxSchema,
  deliveryLabels,
  z,
  type OrderStatus,
} from '@agroconecta/contracts';
import { apiBase, apiRequest, ApiError, useAuth } from './auth-provider';
import Link from 'next/link';
import { PixelButton, PixelLink } from './pixel-controls';
import { ShoppingAccess } from './shopping-access';
import { LineReview } from './product-reviews';
import { ScreenLead } from './screen-lead';
import { LIVE_REFRESH_MS, LiveRefresh, useRemote, WorkspaceAccess } from './workspace-access';


type Role = 'client' | 'producer';
type OrderView = 'all' | 'open' | 'done';
const routes = {
  client: {
    api: '/customer/orders',
    web: '/cuenta/pedidos',
    parent: '/cuenta',
    title: 'Mis pedidos',
  },
  producer: {
    api: '/producer/orders',
    web: '/productor/pedidos',
    parent: '/productor',
    title: 'Pedidos del productor',
  },
};
const labels: Record<OrderStatus, string> = {
  PENDING: 'Pendiente',
  CONFIRMED: 'Confirmado',
  PREPARING: 'En preparación',
  READY_FOR_PICKUP: 'Listo para retiro',
  SHIPPED: 'Enviado',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
};
const orderTone = {
  PENDING: 'warning',
  CONFIRMED: 'info',
  PREPARING: 'info',
  READY_FOR_PICKUP: 'info',
  SHIPPED: 'info',
  DELIVERED: 'success',
  CANCELLED: 'danger',
} as const satisfies Record<OrderStatus, string>;
const closedStatuses = new Set(['DELIVERED', 'CANCELLED']);
const actionLabels: Partial<Record<OrderStatus, string>> = {
  CONFIRMED: 'Confirmar pedido',
  PREPARING: 'Empezar preparación',
  READY_FOR_PICKUP: 'Marcar listo para retiro',
  SHIPPED: 'Marcar como enviado',
  DELIVERED: 'Registrar retiro',
};
const dateFormat = new Intl.DateTimeFormat('es-DO', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Santo_Domingo',
});
const dayFormat = new Intl.DateTimeFormat('es-DO', { dateStyle: 'long', timeZone: 'America/Santo_Domingo' });

const placeSchema = z.object({ data: z.object({ location: z.string() }) });

function PickupPlace({ onUse, disabled }: { onUse: (value: string) => void; disabled: boolean }) {
  const { data } = useRemote('/producer/profile', placeSchema);
  const location = data?.data.location.trim();
  if (!location) return null;
  return (
    <PixelButton
      icon="producers"
      type="button"
      className="secondary pickup-place"
      disabled={disabled}
      onClick={() => onUse(location)}
    >
      Usar ubicación
    </PixelButton>
  );
}

function OrderRating({
  role,
  orderId,
  rating,
  onRated,
}: {
  role: Role;
  orderId: string;
  rating: number | null;
  onRated: () => void;
}) {
  const { session } = useAuth();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  if (rating) return <p>Atención del productor · ★ {rating}/5</p>;
  if (role !== 'client') return null;
  async function choose(score: number) {
    if (!session || busy) return;
    setBusy(true);
    setFailure('');
    try {
      await apiRequest(
        `/customer/orders/${orderId}/rating`,
        { score },
        session.meta.csrfToken,
        'POST',
      );
      onRated();
    } catch {
      setFailure('No se guardó la valoración.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="rating-row" role="group" aria-label="Atención del productor">
      <p>¿Cómo te atendió el productor?</p>
      {[1, 2, 3, 4, 5].map((score) => (
        <PixelButton
          key={score}
          icon="confirm-state"
          className="secondary"
          disabled={busy}
          aria-label={`Valorar con ${score}`}
          onClick={() => void choose(score)}
        >
          <span aria-hidden="true">{'★'.repeat(score)}</span>
        </PixelButton>
      ))}
      {failure ? <p role="alert">{failure}</p> : null}
    </div>
  );
}

function OrderSteps({ status, pickup, history }: {
  status: OrderStatus;
  pickup: boolean;
  history: z.output<typeof orderDetailSchema>['data']['history'];
}) {
  const flow: OrderStatus[] = status === 'CANCELLED'
    ? [...new Set([...history.map((event) => event.status), 'CANCELLED' as const])]
    : ['PENDING', 'CONFIRMED', 'PREPARING', pickup ? 'READY_FOR_PICKUP' : 'SHIPPED', 'DELIVERED'];
  const current = flow.indexOf(status);
  return (
    <ol className="producer-order-steps" aria-label="Estado del pedido">
      {flow.map((step, index) => {
        const when = history.find((event) => event.status === step)?.at;
        return <li key={step} aria-current={index === current ? 'step' : undefined} data-done={index < current || undefined}>
          <strong>{labels[step]}</strong>{when && <OrderDate value={when} />}
        </li>;
      })}
    </ol>
  );
}

function OrderDate({ value }: { value: string }) {
  return <time dateTime={value}>{dateFormat.format(new Date(value))}</time>;
}

function OrdersList({ role, initialView }: { role: Role; initialView: OrderView }) {
  const route = routes[role];
  const [page, setPage] = useState(1);
  const [view, setView] = useState<OrderView>(initialView);
  const [status, setStatus] = useState('');
  const [date, setDate] = useState('');
  const [lastCounts, setLastCounts] = useState<{ date: string; counts: z.output<typeof orderListSchema>['counts'] }>();
  const filters = new URLSearchParams({ page: String(page), pageSize: '10' });
  if (view !== 'all') filters.set('view', view);
  if (status) filters.set('status', status);
  if (date) filters.set('date', date);
  const { data, error, reload, stale, updatedAt } = useRemote(
    `${route.api}?${filters}`,
    orderListSchema,
    LIVE_REFRESH_MS,
  );
  if (data && (lastCounts?.date !== date || lastCounts.counts !== data.counts)) {
    setLastCounts({ date, counts: data.counts });
  }
  const counts = lastCounts?.date === date ? lastCounts.counts : undefined;
  const inbox = useRemote(
    role === 'client' ? '/customer/messages' : '/producer/messages',
    inboxSchema,
    LIVE_REFRESH_MS,
  );
  const fresh = new Set(
    (inbox.data?.data ?? []).filter((thread) => thread.unseen).map((thread) => thread.orderId),
  );
  if (data && page > Math.max(1, data.meta.totalPages)) setPage(Math.max(1, data.meta.totalPages));
  const views = [
    ['all', 'Todos'],
    ['open', 'En curso'],
    ['done', 'Historial'],
  ] as const;
  return (
    <>
      <ScreenLead title={route.title} />
    <div className="workspace-actions">
        <PixelLink icon="previous" href={route.parent}>
          {role === 'client' ? 'Volver a mi cuenta' : 'Volver al panel'}
        </PixelLink>
        <PixelLink icon="edit" href={role === 'client' ? '/cuenta/mensajes' : '/productor/mensajes'}>
          Mensajes
        </PixelLink>
        <LiveRefresh label="Actualizar pedidos" reload={() => { reload(); inbox.reload(); }} stale={stale} updatedAt={updatedAt} />
      </div>
      <div className="producer-order-tabs" role="group" aria-label="Vista de pedidos">
        {views.map(([id, label]) => (
          <PixelButton
            key={id}
            type="button"
            icon="view"
            variant={view === id ? 'primary' : 'secondary'}
            aria-pressed={view === id}
            onClick={() => {
              setView(id);
              setStatus('');
              setPage(1);
            }}
          >
            {label}
            {' '}<span className="producer-count" aria-hidden={!counts || undefined}>{counts?.[id] ?? '–'}</span>
          </PixelButton>
        ))}
      </div>
      <div className="producer-order-filters">
        <div className="field"><label htmlFor="orders-filter-status">Estado del pedido</label><select id="orders-filter-status" value={status} onChange={e => {
          const value = e.target.value;
          setStatus(value);
          if (role === 'producer' || (value && view === 'done' && !closedStatuses.has(value)) ||
              (value && view === 'open' && closedStatuses.has(value))) setView('all');
          setPage(1);
        }}>
          <option value="">Todos los estados</option>
          {Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></div>
        <div className="field"><label htmlFor="orders-filter-date">Fecha del pedido</label><input id="orders-filter-date" type="date" value={date} onChange={e => { setDate(e.target.value); setPage(1); }} /></div>
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <p role="status">Cargando pedidos…</p>
      ) : data.data.length === 0 ? (
        <EmptyState title={status || date ? 'No hay pedidos con esos filtros' : view === 'open'
          ? 'No hay pedidos en curso' : view === 'done' ? 'No hay pedidos en el historial' : 'Aún no hay pedidos'} />
      ) : (
        <div className="producer-order-grid">
          {data.data.map((order) => (
            <article className="account-card order-card" key={order.id}>
              <h2>{role === 'producer' ? order.customerName : order.businessName}</h2>
              <p>
                <StatusChip tone={orderTone[order.status]}>{labels[order.status]}</StatusChip>
                {fresh.has(order.id) ? <span className="cue">Nuevo</span> : null}
              </p>
              <p>
                <OrderDate value={order.createdAt} />
              </p>
              <ul>
                {order.lines.slice(0, 2).map((line) => (
                  <li key={line.productId}>
                    {line.name} ·{' '}
                    {line.presentation
                      ? `${presentationCount(line.quantity, line.presentation)} · ${formatMoney(line.subtotal)}`
                      : `${line.quantity} ${line.unit.label}`}
                  </li>
                ))}
              </ul>
              {order.lines.length > 2 && <p>+{order.lines.length - 2}</p>}
              <p>
                <strong>Total: {formatMoney(order.total)}</strong>
              </p>
              {order.rating ? <p>Atención del productor · ★ {order.rating}/5</p> : null}
              <PixelLink
                icon="view"
                className="button"
                href={`${route.web}/${order.id}`}
                aria-label={role === 'producer'
                  ? `Ver pedido de ${order.customerName} del ${dayFormat.format(new Date(order.createdAt))}`
                  : `Ver pedido de ${order.businessName} del ${dayFormat.format(new Date(order.createdAt))}`}
              >
                Ver pedido
              </PixelLink>
            </article>
          ))}
        </div>
      )}
      {data && (page > 1 || data.meta.totalPages > 1) && (
        <nav className="workspace-actions" aria-label="Paginación de pedidos">
          <PixelButton
            icon="previous"
            className="secondary"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            Anterior
          </PixelButton>
          <span>
            Página {page} de {data.meta.totalPages}
          </span>
          <PixelButton
            icon="next"
            className="secondary"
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

function OrderThread({
  role,
  orderId,
  closed,
  canWrite,
}: {
  role: Role;
  orderId: string;
  closed: boolean;
  canWrite: boolean;
}) {
  const { session } = useAuth();
  const [limit, setLimit] = useState(30);
  const [previous, setPrevious] = useState<z.output<typeof orderMessageListSchema>>();
  const list = useRef<HTMLUListElement>(null);
  const nearBottom = useRef(true);
  const previousHeight = useRef(0);
  const { data, error, reload, stale, updatedAt } = useRemote(
    `${routes[role].api}/${orderId}/messages?limit=${limit}`,
    orderMessageListSchema,
    LIVE_REFRESH_MS,
  );
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const attachment = useRef<{ file: File; id: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const token = session?.meta.csrfToken;
  const visible = data ?? previous;
  useLayoutEffect(() => {
    const element = list.current;
    if (!element || !data) return;
    if (previousHeight.current) {
      element.scrollTop += element.scrollHeight - previousHeight.current;
      previousHeight.current = 0;
    } else if (nearBottom.current) element.scrollTop = element.scrollHeight;
  }, [data]);

  const lastMessageId = data ? data.data.at(-1)?.id ?? null : undefined;
  useEffect(() => {
    if (lastMessageId === undefined || !token) return;
    const read = () => {
      if (document.visibilityState === 'visible')
        void apiRequest(`${routes[role].api}/${orderId}/seen`, { lastMessageId }, token, 'POST').catch(() => undefined);
    };
    read();
    document.addEventListener('visibilitychange', read);
    return () => document.removeEventListener('visibilitychange', read);
  }, [lastMessageId, orderId, role, token]);
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || busy || !canWrite) return;
    const message = text.trim();
    if ((!message && !file) || message.length > 1000 || /[<>]/.test(message)) {
      setFailure('Escribe un mensaje de hasta 1000 caracteres o adjunta una imagen.');
      return;
    }
    if (file && file.size > 5 * 1024 * 1024) {
      setFailure('La foto es muy grande. Elige una de hasta 5 MB.');
      return;
    }
    setBusy(true);
    setFailure('');
    try {
      if (file && attachment.current?.file !== file) {
        const body = new FormData();
        body.set('file', file);
        const response = await fetch(`${apiBase}/api/v1/orders/${orderId}/message-media`, {
          method: 'POST',
          credentials: 'include',
          cache: 'no-store',
          headers: { 'X-CSRF-Token': session.meta.csrfToken },
          body,
        });
        const result = await response.json();
        if (!response.ok)
          throw new ApiError(response.status, result.error?.code ?? 'INTERNAL_ERROR');
        attachment.current = { file, id: z.object({ data: z.object({ id: z.uuid() }) }).parse(result).data.id };
      }
      await apiRequest(
        `${routes[role].api}/${orderId}/messages`,
        { text: message, ...(file && attachment.current ? { imageId: attachment.current.id } : {}) },
        session.meta.csrfToken,
        'POST',
      );
      setText('');
      setFile(null);
      attachment.current = null;
      if (fileInput.current) fileInput.current.value = '';
      reload();
    } catch (err) {
      setFailure(
        err instanceof ApiError && err.status === 409
          ? 'Este pedido ya no admite mensajes.'
          : err instanceof ApiError && err.status === 403
            ? 'Tu cuenta no puede escribir en este pedido.'
            : err instanceof ApiError && err.status === 415
              ? 'Usa una imagen JPG, PNG o WebP sin animación.'
              : 'No pudimos enviar el mensaje. Actualiza la conversación y vuelve a intentarlo.',
      );
      if (err instanceof ApiError && err.status === 400) attachment.current = null;
    } finally {
      setBusy(false);
    }
  }
  return (
    <section id="chat" aria-label="Hilo del pedido" className={role === 'producer' ? 'producer-chat' : undefined}>
      <div className="chat-bar">
        <h2>Chat</h2>
        <LiveRefresh label="Actualizar mensajes" disabled={busy} reload={reload} stale={stale} updatedAt={updatedAt} />
      </div>
      {closed && <div className="notice" role="status"><strong>Pedido cerrado</strong>
        <p>El pedido está cerrado. Aquí puedes leer la conversación.</p>
      </div>}
      {!closed && !canWrite && <p>Solo lectura.</p>}
      {error ? (
        <p role="alert">{error}</p>
      ) : !visible ? (
        <p role="status">Cargando mensajes…</p>
      ) : visible.data.length === 0 ? (
        <p>Sin mensajes.</p>
      ) : (
        <>
        {visible.hasEarlier && <PixelButton icon="previous" className="secondary" disabled={!data} onClick={() => {
          previousHeight.current = list.current?.scrollHeight ?? 0;
          setPrevious(visible);
          setLimit(limit + 30);
        }}>Ver mensajes anteriores</PixelButton>}
        <ul className="chat-thread" aria-label="Conversación" tabIndex={0} ref={list} onScroll={(event) => {
          const el = event.currentTarget;
          nearBottom.current = el.scrollHeight - el.clientHeight - el.scrollTop < 48;
        }}>
          {visible.data.flatMap((message, index) => {
            const day = dayFormat.format(new Date(message.createdAt));
            const previousDay = index ? dayFormat.format(new Date(visible.data[index - 1].createdAt)) : undefined;
            const bubble = <li key={message.id} className={message.role === role ? 'mine' : 'theirs'}>
              <p>
                <strong>{message.authorName}</strong> · <OrderDate value={message.createdAt} />
              </p>
              {message.text && <p>{message.text}</p>}
              {message.image && (
                <a href={`${apiBase}${message.image.url}`} target="_blank" rel="noreferrer">
                  <Image
                    src={`${apiBase}${message.image.url}?variant=thumbnail`}
                    alt={`Imagen de ${message.authorName}`}
                    width={200}
                    height={150}
                    style={{ objectFit: 'contain', maxWidth: '100%' }}
                    unoptimized
                  />
                </a>
              )}
            </li>;
            return role === 'producer' && day !== previousDay
              ? [<li className="chat-day" key={`day-${day}`}>{day}</li>, bubble] : [bubble];
          })}
        </ul>
        </>
      )}
      {canWrite && (
        <form className={role === 'producer' ? 'producer-chat-composer' : undefined} onSubmit={(event) => void send(event)}>
          <div className="field chat-field">
            <label htmlFor={`message-${orderId}`}>Mensaje</label>
            <div className="chat-compose">
              <textarea
                id={`message-${orderId}`}
                maxLength={1000}
                value={text}
                onChange={(event) => setText(event.target.value)}
                disabled={busy}
              />
              <PixelButton icon="edit" type="submit" disabled={busy || (!text.trim() && !file)}>
                Enviar mensaje
              </PixelButton>
            </div>
          </div>
          <div className="field">
            <label htmlFor={`attachment-${orderId}`}>Adjuntar imagen (opcional)</label>
            <input
              ref={fileInput}
              id={`attachment-${orderId}`}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={(event) => {
                attachment.current = null;
                setFile(event.currentTarget.files?.[0] ?? null);
              }}
            />
          </div>
          {failure && (
            <p role="alert" className="form-error">
              {failure}
            </p>
          )}
        </form>
      )}
    </section>
  );
}

function OrderDetail({ role, id, chat }: { role: Role; id: string; chat?: boolean }) {
  const route = routes[role];
  const { session, refresh } = useAuth();
  const { data, error, code, reload, stale, updatedAt } = useRemote(
    `${route.api}/${id}`,
    orderDetailSchema,
    LIVE_REFRESH_MS,
  );
  const [draftNote, setNote] = useState<string | null>(null);
  const note = draftNote ?? data?.data.pickupNote ?? '';
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [failure, setFailure] = useState('');
  const order = data?.data;
  const closed = order?.status === 'DELIVERED' || order?.status === 'CANCELLED';
  const canManage = role === 'producer' && session?.data.producerStatus === 'approved';
  const pickup = order?.fulfillment === 'pickup';
  const next = canManage && order
    ? order.status === 'PREPARING' && !pickup ? 'SHIPPED' : nextOrderStatus[order.status]
    : undefined;

  async function savePickup() {
    if (!session || busy || !note.trim()) return;
    setBusy(true); setFailure(''); setNotice('');
    try {
      await apiRequest(route.api + '/' + id + '/pickup', { pickupNote: note.trim() }, session.meta.csrfToken, 'PATCH');
      setNotice('El cliente ya puede ver dónde y a qué hora recoger su pedido.');
      reload();
    } catch {
      setFailure('No pudimos guardar el lugar y el horario. Actualiza el pedido y vuelve a intentarlo.');
    } finally { setBusy(false); }
  }

  async function change(status: OrderStatus, receipt = false) {
    if (!session || busy) return;
    if (
      status === 'CANCELLED' &&
      !(await confirmAction(
        '¿Cancelar este pedido y devolver los productos al inventario?',
        role === 'client' ? 'Cancelar pedido' : 'Rechazar pedido',
      ))
    )
      return;
    setBusy(true);
    setFailure('');
    setNotice('');
    try {
      const input =
        role === 'client'
          ? {}
          : { status, ...(status === 'READY_FOR_PICKUP' ? { pickupNote: note.trim() } : {}) };
      const path = role === 'client'
        ? `${route.api}/${id}/${receipt ? 'receipt' : 'cancel'}`
        : `${route.api}/${id}/status`;
      const result = orderDetailSchema.parse(
        await apiRequest(path, input, session.meta.csrfToken, role === 'client' ? 'POST' : 'PATCH'),
      );
      setNotice(receipt ? 'Recepción confirmada.' : `Estado actualizado: ${labels[result.data.status]}.`);
      setNote(null);
      reload();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'INVALID_TRANSITION') {
        setFailure('El estado del pedido cambió. Revisa los datos actualizados.');
        reload();
      } else if (err instanceof ApiError && err.code === 'ORDER_STOCK_CONFLICT') {
        setFailure('No se pudo reponer el inventario. El pedido sigue pendiente.');
      } else if (err instanceof ApiError && err.status === 403) {
        setFailure('Tu cuenta no puede realizar este cambio.');
        void refresh();
      } else {
        setFailure('No pudimos comprobar el cambio. Actualiza el pedido antes de reintentar.');
      }
    } finally {
      setBusy(false);
    }
  }

  if (chat) return (
    <>
      <ScreenLead title={order ? (role === 'client' ? order.businessName : order.customerName) : 'Conversación'} />
      <div className="workspace-actions">
        <PixelLink icon="previous" href={route.parent + '/mensajes'}>Volver a mensajes</PixelLink>
        <PixelLink icon="view" href={route.web + '/' + id}>Ver pedido</PixelLink>
      </div>
      {error ? <p role="alert">{error}</p> : !order ? <p role="status">Cargando conversación…</p> :
        <OrderThread role={role} orderId={id} closed={closed}
          canWrite={!closed && (role === 'client' || canManage)} />}
    </>
  );
  return (
    <>
      <ScreenLead title="Detalle del pedido" />
      <div className="workspace-actions">
        <PixelLink icon="previous" href={role === 'client' && closed ? `${route.web}?vista=historial` : route.web}>
          Volver a pedidos
        </PixelLink>
        <LiveRefresh label="Actualizar pedido" disabled={busy} reload={reload} stale={stale} updatedAt={updatedAt} />
      </div>
      {notice && <p role="status">{notice}</p>}
      {failure && (
        <p role="alert" className="form-error">
          {failure}
        </p>
      )}
      {error ? (
        <p role="alert">{code === 'NOT_FOUND' ? 'Pedido no disponible.' : error}</p>
      ) : !order ? (
        <p role="status">Cargando pedido…</p>
      ) : (
        <section className="account-card">
          <h2>{role === 'producer' ? order.customerName : order.businessName}</h2>
          <p>
            <OrderDate value={order.createdAt} />
          </p>
          <OrderSteps status={order.status} pickup={pickup} history={order.history} />
          {!pickup && (
            <p>
              <strong>{deliveryLabels[order.fulfillment]}</strong> · {order.delivery?.place}<br />
              Dirección: {order.deliveryAddress}
            </p>
          )}
          {pickup && order.status !== 'CANCELLED' && (order.pickupNote || next !== 'READY_FOR_PICKUP') && (
            <p>
              <strong>Retiro.</strong>{' '}
              <span style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {order.pickupNote ?? order.delivery?.place ?? 'Por coordinar.'}
              </span>
            </p>
          )}
          {next === 'READY_FOR_PICKUP' && (
            <div className="field">
              <label htmlFor="pickup-note">Lugar y horario de retiro</label>
              <PickupPlace disabled={busy} onUse={setNote} />
              <textarea
                id="pickup-note"
                maxLength={500}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                disabled={busy}
              />
              <PixelButton icon="save" disabled={busy || !note.trim() || note.trim() === order.pickupNote} onClick={() => void savePickup()}>
                Guardar lugar y horario
              </PixelButton>
            </div>
          )}
          <div className={next && role === 'producer' ? 'workspace-actions producer-actions producer-order-actions' : 'workspace-actions'}>
            {next && (
              <PixelButton
                icon="confirm-state"
                className="button screen-save"
                disabled={busy || (next === 'READY_FOR_PICKUP' && !note.trim())}
                onClick={() => void change(next)}
              >
                {next === 'DELIVERED' && !pickup ? 'Registrar entrega' : actionLabels[next]}
              </PixelButton>
            )}
            {(role === 'client' || canManage) && order.status === 'PENDING' && (
              <PixelButton
                icon="remove-product"
                variant="danger-outline"
                disabled={busy}
                onClick={() => void change('CANCELLED')}
              >
                {role === 'client' ? 'Cancelar pedido' : 'Rechazar pedido'}
              </PixelButton>
            )}
          </div>
          <ul className="order-product-lines">
            {order.lines.map((line) => (
              <li key={line.productId}>
                <Link href={`/productos/${line.productId}`}>{line.name}</Link>
                {' · '}
                {line.presentation
                  ? `${presentationCount(line.quantity, line.presentation)} · ${formatMoney(line.subtotal)}`
                  : `${line.quantity} ${line.unit.label} × ${formatMoney(line.unitPrice)} = ${formatMoney(line.subtotal)}`}
              </li>
            ))}
          </ul>
          <p>
            <strong>Total: {formatMoney(order.total)}</strong>
          </p>
          {role === 'client' && <div className="workspace-actions">
            <PixelLink icon="edit" variant={closed ? 'secondary' : 'primary'} href={route.parent + '/mensajes/' + id}>
              {closed ? 'Ver conversación' : 'Escribir al productor'}
            </PixelLink>
            {order.receivedAt && (order.reviews?.length ?? 0) < order.lines.length &&
              <PixelLink icon="review" variant="secondary" href="#resenas">Dejar reseña</PixelLink>}
          </div>}
          {order.status === 'DELIVERED' && role === 'client' && !order.receivedAt && (
            <PixelButton icon="confirm-state" disabled={busy} onClick={() => void change('DELIVERED', true)}>
              Confirmar recepción
            </PixelButton>
          )}
          {order.receivedAt && <section id="resenas" className="order-review-section" aria-label="Reseñas de este pedido">
            <h3>Reseñas de los productos</h3>
            {order.lines.map(line => <LineReview key={line.productId} line={line} orderId={id}
              review={order.reviews?.find(item => item.productId === line.productId)}
              customer={role === 'client'} canReply={canManage} reload={reload} />)}
          </section>}
          {order.receivedAt && <p>Recepción confirmada · <OrderDate value={order.receivedAt} /></p>}
          {order.status === 'DELIVERED' && (order.receivedAt || order.rating) && (
            <OrderRating
              role={role}
              orderId={order.id}
              rating={order.rating}
              onRated={reload}
            />
          )}
          <p>
            {pickup ? 'Retiro' : 'Envío'}{' '}
            {formatMoney(order.delivery?.cost ?? order.pickupCost)}
          </p>
          {role === 'producer' && <PixelLink icon="edit" className="button" href={route.parent + '/mensajes/' + id}>
            Abrir conversación
          </PixelLink>}
        </section>
      )}
    </>
  );
}

export function OrdersWorkspace({ role, id, chat, initialView = 'all' }: { role: Role; id?: string; chat?: boolean; initialView?: OrderView }) {
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <ShoppingAccess>
        <WorkspaceAccess role={role}>
          {id ? <OrderDetail key={id} role={role} id={id} chat={chat} /> : <OrdersList key={initialView} role={role} initialView={initialView} />}
        </WorkspaceAccess>
      </ShoppingAccess>
    </main>
  );
}
