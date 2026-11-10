'use client';

import { useState, type FormEvent } from 'react';
import {
  nextOrderStatus,
  orderDetailSchema,
  orderListSchema,
  orderMessageListSchema,
  presentationMoney,
  type OrderStatus,
} from '@agroconecta/contracts';
import { apiRequest, ApiError, useAuth } from './auth-provider';
import { PixelButton, PixelLink } from './pixel-controls';
import { ShoppingAccess } from './shopping-access';
import { ScreenLead } from './screen-lead';
import { useRemote, WorkspaceAccess } from './workspace-access';

type Role = 'client' | 'producer';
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
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
};
const actionLabels: Partial<Record<OrderStatus, string>> = {
  CONFIRMED: 'Confirmar pedido',
  PREPARING: 'Empezar preparación',
  READY_FOR_PICKUP: 'Marcar listo para retiro',
  DELIVERED: 'Registrar retiro',
};
const dateFormat = new Intl.DateTimeFormat('es-DO', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Santo_Domingo',
});

function OrderDate({ value }: { value: string }) {
  return <time dateTime={value}>{dateFormat.format(new Date(value))}</time>;
}

function OrdersList({ role }: { role: Role }) {
  const route = routes[role];
  const [page, setPage] = useState(1);
  const { data, error, reload } = useRemote(
    `${route.api}?page=${page}&pageSize=10`,
    orderListSchema,
  );
  return (
    <>
      <ScreenLead
        title={route.title}
        lead={
          role === 'client'
            ? 'Cada compra pasa de pendiente a listo para retiro. Abre el pedido para ver el lugar y escribirle al productor.'
            : 'Abre un pedido para confirmarlo, prepararlo y marcar el retiro. El cliente ve el mismo estado.'
        }
      />
      <div className="workspace-actions">
        <PixelLink icon="previous" href={route.parent}>
          {role === 'client' ? 'Volver a mi cuenta' : 'Volver al panel'}
        </PixelLink>
        <PixelButton icon="refresh" className="secondary" onClick={reload}>
          Actualizar pedidos
        </PixelButton>
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <p role="status">Cargando pedidos…</p>
      ) : data.data.length === 0 ? (
        <p role="status">
          Aún no hay pedidos en esta página. Un pedido aparece cuando un cliente confirma la compra.
        </p>
      ) : (
        <div className="catalog-grid">
          {data.data.map((order) => (
            <article className="account-card" key={order.id}>
              <h2>{order.businessName}</h2>
              <p style={{ overflowWrap: 'anywhere' }}>Pedido {order.id}</p>
              <p>
                <OrderDate value={order.createdAt} /> · {labels[order.status]}
              </p>
              <ul>
                {order.lines.map((line) => (
                  <li key={line.productId}>
                    {line.name} ·{' '}
                    {line.presentation
                      ? presentationMoney(line.quantity, line.presentation, line.subtotal)
                      : `${line.quantity} ${line.unit.label}`}
                  </li>
                ))}
              </ul>
              <p>
                <strong>Total: DOP {order.total}</strong>
              </p>
              <PixelLink
                icon="view"
                href={`${route.web}/${order.id}`}
                aria-label={`Ver pedido ${order.id}`}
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
  const { data, error, reload } = useRemote(
    `${routes[role].api}/${orderId}/messages`,
    orderMessageListSchema,
  );
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || busy || !canWrite) return;
    const message = text.trim();
    if (!message || message.length > 1000 || /[<>]/.test(message)) {
      setFailure('Escribe un mensaje de hasta 1000 caracteres, sin HTML.');
      return;
    }
    setBusy(true);
    setFailure('');
    try {
      await apiRequest(
        `${routes[role].api}/${orderId}/messages`,
        { text: message },
        session.meta.csrfToken,
        'POST',
      );
      setText('');
      reload();
    } catch (err) {
      setFailure(
        err instanceof ApiError && err.status === 409
          ? 'Este pedido ya no admite mensajes.'
          : err instanceof ApiError && err.status === 403
            ? 'Tu cuenta no puede escribir en este pedido.'
            : 'No pudimos enviar el mensaje. Actualiza el hilo e inténtalo de nuevo.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section aria-label="Hilo del pedido">
      <h3>Mensajes del pedido</h3>
      {closed && (
        <p>Este pedido está cerrado. El hilo se conserva y ya no se puede escribir.</p>
      )}
      {!closed && !canWrite && (
        <p>Puedes leer el hilo, pero no escribir.</p>
      )}
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <p role="status">Cargando mensajes…</p>
      ) : data.data.length === 0 ? (
        <p>Todavía no hay mensajes. El pedido puede avanzar igual.</p>
      ) : (
        <ol>
          {data.data.map((message) => (
            <li key={message.id}>
              <p>
                <strong>{message.authorName}</strong> ·{' '}
                {message.role === 'client' ? 'Cliente' : 'Productor'} ·{' '}
                <OrderDate value={message.createdAt} />
              </p>
              <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{message.text}</p>
            </li>
          ))}
        </ol>
      )}
      <PixelButton icon="refresh" className="secondary" disabled={busy} onClick={reload}>
        Actualizar mensajes
      </PixelButton>
      {canWrite && (
        <form onSubmit={(event) => void send(event)}>
          <div className="field">
            <label htmlFor={`message-${orderId}`}>Mensaje</label>
            <textarea
              id={`message-${orderId}`}
              maxLength={1000}
              value={text}
              onChange={(event) => setText(event.target.value)}
              disabled={busy}
              required
            />
          </div>
          {failure && (
            <p role="alert" className="form-error">
              {failure}
            </p>
          )}
          <PixelButton icon="edit" type="submit" disabled={busy || !text.trim()}>
            Enviar mensaje
          </PixelButton>
        </form>
      )}
    </section>
  );
}

function OrderDetail({ role, id }: { role: Role; id: string }) {
  const route = routes[role];
  const { session, refresh } = useAuth();
  const { data, error, code, reload } = useRemote(`${route.api}/${id}`, orderDetailSchema);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [failure, setFailure] = useState('');
  const order = data?.data;
  const canManage = role === 'producer' && session?.data.producerStatus === 'approved';
  const next = canManage && order ? nextOrderStatus[order.status] : undefined;

  async function change(status: OrderStatus) {
    if (!session || busy) return;
    if (
      status === 'CANCELLED' &&
      !window.confirm('¿Cancelar este pedido pendiente y devolver las cantidades al inventario?')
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
      const path = role === 'client' ? `${route.api}/${id}/cancel` : `${route.api}/${id}/status`;
      const result = orderDetailSchema.parse(
        await apiRequest(path, input, session.meta.csrfToken, role === 'client' ? 'POST' : 'PATCH'),
      );
      setNotice(`Estado actualizado: ${labels[result.data.status]}.`);
      setNote('');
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

  return (
    <>
      <ScreenLead
        title="Detalle del pedido"
        lead="El chat está más abajo y no cambia el estado. Al entregar o cancelar, se puede leer y ya no escribir."
      />
      <div className="workspace-actions">
        <PixelLink icon="previous" href={route.web}>
          Volver a pedidos
        </PixelLink>
        <PixelButton icon="refresh" className="secondary" disabled={busy} onClick={reload}>
          Actualizar pedido
        </PixelButton>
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
          <h2>{order.businessName}</h2>
          <p style={{ overflowWrap: 'anywhere' }}>Pedido {order.id}</p>
          <p>
            <OrderDate value={order.createdAt} /> · <strong>{labels[order.status]}</strong>
          </p>
          <ul>
            {order.lines.map((line) => (
              <li key={line.productId}>
                {line.name} ·{' '}
                {line.presentation
                  ? presentationMoney(line.quantity, line.presentation, line.subtotal)
                  : `${line.quantity} ${line.unit.label} × DOP ${line.unitPrice} = DOP ${line.subtotal}`}
              </li>
            ))}
          </ul>
          <p>
            <strong>Total: DOP {order.total}</strong>
          </p>
          <p>
            Pago simulado {order.payment.status === 'voided' ? 'anulado' : 'aprobado'} · Retiro DOP{' '}
            {order.pickupCost}
          </p>
          <h3>Coordinación del retiro</h3>
          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {order.pickupNote ??
              'El productor indicará el lugar y horario cuando el pedido esté listo.'}
          </p>
          <h3>Historial</h3>
          <ol>
            {order.history.map((event) => (
              <li key={event.status}>
                {labels[event.status]} · <OrderDate value={event.at} />
              </li>
            ))}
          </ol>
          {next === 'READY_FOR_PICKUP' && (
            <div className="field">
              <label htmlFor="pickup-note">Lugar y horario de retiro</label>
              <textarea
                id="pickup-note"
                maxLength={500}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                disabled={busy}
              />
            </div>
          )}
          <div className="workspace-actions">
            {next && (
              <PixelButton
                icon="confirm-state"
                className="button screen-save"
                disabled={busy || (next === 'READY_FOR_PICKUP' && !note.trim())}
                onClick={() => void change(next)}
              >
                {actionLabels[next]}
              </PixelButton>
            )}
            {(role === 'client' || canManage) && order.status === 'PENDING' && (
              <PixelButton
                icon="remove-product"
                className="secondary"
                disabled={busy}
                onClick={() => void change('CANCELLED')}
              >
                {role === 'client' ? 'Cancelar pedido' : 'Rechazar pedido'}
              </PixelButton>
            )}
          </div>
          <OrderThread
            role={role}
            orderId={order.id}
            closed={order.status === 'DELIVERED' || order.status === 'CANCELLED'}
            canWrite={
              order.status !== 'DELIVERED' &&
              order.status !== 'CANCELLED' &&
              (role === 'client' || session?.data.producerStatus === 'approved')
            }
          />
        </section>
      )}
    </>
  );
}

export function OrdersWorkspace({ role, id }: { role: Role; id?: string }) {
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <ShoppingAccess>
        <WorkspaceAccess role={role}>
          {id ? <OrderDetail key={id} role={role} id={id} /> : <OrdersList role={role} />}
        </WorkspaceAccess>
      </ShoppingAccess>
    </main>
  );
}
