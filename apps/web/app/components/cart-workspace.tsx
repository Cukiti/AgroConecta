'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  cartSchema, checkQuantitySelection, checkoutQuoteSchema, deliveryLabels, formatCents,
  presentationCount, presentationPlural, purchaseSubtotal, purchaseUnitPrice, stepQuantity, type z,
} from '@agroconecta/contracts';
import { apiRequest, ApiError, NetworkError, useAuth } from './auth-provider';
import { useFeedback } from './app-feedback';
import { touchCart } from './cart-cue';
import { CatalogPhoto } from './catalog-photo';
import { PurchaseSteps } from './purchase-steps';
import { formatMoney } from './format';
import { PixelButton, PixelLink } from './pixel-controls';
import { PixelIcon } from './pixel-icon';
import { QuantityStepper } from './quantity-stepper';
import { ScreenLead } from './screen-lead';
import { EmptyState } from './ui';
import { ScreenSkeleton } from './route-loading';
import { useRemote } from './workspace-access';

type CartGroup = z.output<typeof cartSchema>['data'][number];
type CartItem = CartGroup['items'][number];
type Draft = { value: string; error?: string };
type Removed = { group: CartGroup; item: CartItem };

function selection(item: CartItem, quantity: string) {
  const p = item.product;
  return p && checkQuantitySelection(quantity, p.stock, p.unit.quantityScale, p.minimumQuantity);
}

function CartLine({ item, draft, locked, onEdit, onSave, onRemove }: {
  item: CartItem;
  draft?: Draft;
  locked: boolean;
  onEdit: (value: string) => void;
  onSave: () => void;
  onRemove: () => void;
}) {
  const p = item.product;
  const quantity = draft?.value ?? item.quantity;
  const picked = selection(item, quantity);
  const preview = picked?.valid ? picked.quantity : item.quantity;
  const price = p ? purchaseUnitPrice(p.price, p.wholesaleTiers, preview) : null;
  const subtotal = price !== null && picked?.valid ? purchaseSubtotal(price, preview) : null;
  const id = `cart-${item.productId}`;
  const available = p?.availability === 'available';
  const less = p ? stepQuantity(quantity, -1, p.stock, p.unit.quantityScale, p.minimumQuantity) : quantity;
  const more = p ? stepQuantity(quantity, 1, p.stock, p.unit.quantityScale, p.minimumQuantity) : quantity;
  const validation = picked?.valid === false && available
    ? picked.reason === 'below_minimum' ? `El mínimo es ${p.minimumQuantity}.`
      : picked.reason === 'exceeds_stock' ? `Quedan ${p.stock}.`
        : p.unit.quantityScale === 0 && quantity.includes('.') ? 'Pide una cantidad entera.'
          : 'Indica una cantidad mayor que cero y válida para esta unidad.'
    : '';
  return (
    <article className="cart-line" id={`${id}-line`} tabIndex={-1}>
      <div className="cart-thumb" aria-hidden="true">
        <CatalogPhoto path={p?.coverImage.url} sizes="70px" fallback={<PixelIcon name="catalog" />} />
      </div>
      <div className="cart-line-product">
        <h3>{p ? <a href={`/productos/${p.id}`}>{p.name}</a> : 'Producto fuera del catálogo'}</h3>
        {p && price !== null && <p>
          {p.presentation ? `${presentationCount(preview, p.presentation)} · ` : ''}
          {formatMoney(price)} / {p.unit.label}
        </p>}
        {!available && <p>{p ? 'Agotado' : 'No disponible'} · Cantidad guardada: {item.quantity}</p>}
      </div>
      {available && <div className="field cart-quantity">
        <label htmlFor={id}>
          <span className="visually-hidden">Cantidad de {p.name} (</span>
          <span aria-hidden="true">Cantidad</span>
          <span className="visually-hidden">{p.presentation ? presentationPlural(p.presentation) : p.unit.label})</span>
        </label>
        <QuantityStepper
          decrease={{ disabled: locked || less === quantity, 'aria-label': `Restar a ${p.name}`, onClick: () => onEdit(less) }}
          increase={{ disabled: locked || more === quantity, 'aria-label': `Sumar a ${p.name}`, onClick: () => onEdit(more) }}
        >
          <input id={id} type="text" value={quantity} inputMode={p.unit.quantityScale === 0 ? 'numeric' : 'decimal'}
            disabled={locked} maxLength={15} autoComplete="off"
            aria-invalid={!!(validation || draft?.error)} aria-describedby={`${id}-status`}
            onChange={(event) => onEdit(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') { event.preventDefault(); onSave(); }
            }}
          />
        </QuantityStepper>
      </div>}
      <div className="cart-line-end">
        {subtotal !== null && <strong>{formatMoney(formatCents(subtotal))}</strong>}
        <PixelButton type="button" icon="remove-product" variant="ghost" className="cart-remove" disabled={locked}
          aria-label={`Quitar ${p?.name ?? 'producto no disponible'} del carrito`} onClick={onRemove}>Quitar</PixelButton>
      </div>
      <div className="cart-line-status" id={`${id}-status`}>
        {draft?.error ? <>
          <p role="alert" className="form-error">{draft.error}</p>
          {available && <PixelButton type="button" icon="refresh" variant="secondary" disabled={locked} onClick={onSave}>Reintentar cantidad</PixelButton>}
        </> : <p role="status">{validation || (draft && available ? 'Guardando cantidad…' : '')}</p>}
      </div>
    </article>
  );
}

function CartSummary({ group, drafts, reviewing, locked, onReview }: {
  group: CartGroup;
  drafts: Record<string, Draft>;
  reviewing: boolean;
  locked: boolean;
  onReview: () => void;
}) {
  let subtotal: bigint | null = BigInt(0);
  for (const item of group.items) {
    const picked = selection(item, drafts[item.productId]?.value ?? item.quantity);
    const p = item.product;
    if (!p || p.availability !== 'available' || !picked?.valid) { subtotal = null; break; }
    subtotal += purchaseSubtotal(purchaseUnitPrice(p.price, p.wholesaleTiers, picked.quantity), picked.quantity);
  }
  const hasDraft = group.items.some(({ productId }) => drafts[productId]);
  const signature = JSON.stringify(group.items.map(({ productId, quantity, product }) =>
    [productId, quantity, product?.price, product?.wholesaleTiers]));
  const quote = useRemote(!hasDraft && subtotal !== null ? `/customer/checkout/${group.producerId}` : null,
    checkoutQuoteSchema, undefined, false, signature);
  const summary = quote.data?.data;
  const delivery = summary?.delivery;
  return (
    <aside className="purchase-summary" aria-label={`Resumen de ${group.businessName ?? 'la finca'}`}>
      <h3>Resumen</h3>
      <dl className="purchase-totals">
        <div><dt>Subtotal</dt><dd>{subtotal === null ? '—' : formatMoney(formatCents(subtotal))}</dd></div>
        <div><dt>{delivery ? deliveryLabels[delivery.mode] : 'Retiro o entrega'}</dt>
          <dd>{delivery ? formatMoney(delivery.cost) : 'Por elegir'}</dd></div>
        <div className="purchase-total"><dt>{summary ? 'Total' : 'Total de productos'}</dt>
          <dd>{summary ? formatMoney(summary.total) : subtotal === null ? '—' : formatMoney(formatCents(subtotal))}</dd></div>
      </dl>
      <PixelButton type="button" icon="confirm-state" disabled={locked} aria-busy={reviewing}
        onClick={onReview}>Revisar compra</PixelButton>
    </aside>
  );
}

export function CartWorkspace() {
  const router = useRouter();
  const { session } = useAuth();
  const notify = useFeedback();
  const { data, error, reload } = useRemote('/customer/cart', cartSchema);
  const [local, setLocal] = useState<CartGroup[]>();
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [removing, setRemoving] = useState('');
  const [reviewing, setReviewing] = useState('');
  const [removed, setRemoved] = useState<Removed>();
  const [refreshing, setRefreshing] = useState(false);
  const queue = useRef<Record<string, Draft>>({});
  const committed = useRef(new Map<string, string>());
  const uncertain = useRef(new Set<string>());
  const timers = useRef(new Map<string, number>());
  const saves = useRef(new Map<string, Promise<boolean>>());
  const navigation = useRef(false);
  const mutation = useRef(false);
  const cart = local ?? data?.data;
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);

  function announce(message: string, failed = false, retry?: () => void) {
    notify({ message, tone: failed ? 'danger' : 'success', retry });
  }
  function setDraft(id: string, draft?: Draft) {
    if (draft) queue.current[id] = draft;
    else delete queue.current[id];
    setDrafts({ ...queue.current });
  }
  function cancelTimer(id: string) {
    window.clearTimeout(timers.current.get(id));
    timers.current.delete(id);
  }
  function updateCart(update: (rows: CartGroup[]) => CartGroup[]) {
    setLocal((current) => update(current ?? data?.data ?? []));
  }

  function save(item: CartItem) {
    const id = item.productId;
    cancelTimer(id);
    const active = saves.current.get(id);
    if (active) return active;
    const pending = Promise.resolve().then(async () => {
      if (!session || !item.product || item.product.availability !== 'available') return false;
      let current = committed.current.get(id) ?? item.quantity;
      let changed = false;
      while (queue.current[id]) {
        const { value } = queue.current[id];
        const picked = selection(item, value);
        if (!picked?.valid) return false;
        if (picked.quantity === current && !uncertain.current.has(id)) { setDraft(id); break; }
        try {
          await apiRequest(`/customer/cart/items/${id}`, { quantity: picked.quantity },
            session.meta.csrfToken, 'PUT');
        } catch (failure) {
          uncertain.current.add(id);
          if (queue.current[id]) setDraft(id, {
            value: queue.current[id].value,
            error: failure instanceof ApiError && [400, 404].includes(failure.status)
              ? 'Cambió la disponibilidad. Actualiza el carrito y revisa esta cantidad.'
              : 'No se guardó esta cantidad. Reintenta para continuar.',
          });
          return false;
        }
        current = picked.quantity;
        uncertain.current.delete(id);
        committed.current.set(id, current);
        const quantity = current;
        updateCart((rows) => rows.map((group) => ({
          ...group, items: group.items.map((line) => line.productId === id ? { ...line, quantity } : line),
        })));
        touchCart();
        changed = true;
        if (queue.current[id]?.value === value) setDraft(id);
      }
      if (changed) announce('Cantidad actualizada');
      return selection(item, current)?.valid === true;
    }).finally(() => saves.current.delete(id));
    saves.current.set(id, pending);
    return pending;
  }

  function edit(item: CartItem, value: string) {
    if (navigation.current || mutation.current) return;
    const id = item.productId;
    cancelTimer(id);
    setDraft(id, { value });
    if (selection(item, value)?.valid)
      timers.current.set(id, window.setTimeout(() => void save(item), 450));
  }

  async function review(group: CartGroup) {
    if (navigation.current || mutation.current) return;
    navigation.current = true;
    setReviewing(group.producerId);
    const otherEdits = (cart ?? []).filter(({ producerId }) => producerId !== group.producerId)
      .flatMap(({ items }) => items).filter((item) => {
        const draft = queue.current[item.productId];
        return draft && item.product?.availability === 'available' && selection(item, draft.value)?.valid;
      });
    const lines = [...group.items, ...otherEdits];
    const outcomes = await Promise.all(lines.map(save));
    const index = outcomes.indexOf(false);
    if (index === -1) {
      router.push(`/checkout/${group.producerId}`);
      return;
    }
    navigation.current = false;
    setReviewing('');
    const item = lines[index];
    announce(`Revisa ${item.product?.name ?? 'el producto no disponible'} antes de continuar.`, true);
    requestAnimationFrame(() => {
      const id = `cart-${item.productId}`;
      const field = document.getElementById(id) ?? document.getElementById(`${id}-line`);
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: 'center' });
    });
  }

  async function remove(group: CartGroup, item: CartItem) {
    if (!session || mutation.current || navigation.current) return;
    mutation.current = true;
    const id = item.productId;
    const focusedLine = document.activeElement?.closest('.cart-line')?.id === `cart-${id}-line`;
    setRemoving(id);
    cancelTimer(id);
    const draft = queue.current[id];
    setDraft(id);
    try {
      await saves.current.get(id);
      await apiRequest(`/customer/cart/items/${id}`, {}, session.meta.csrfToken, 'DELETE');
      uncertain.current.delete(id);
      const quantity = committed.current.get(id) ?? item.quantity;
      updateCart((rows) => rows.map((g) => ({ ...g, items: g.items.filter((line) => line.productId !== id) }))
        .filter((g) => g.items.length > 0));
      setRemoved({ group, item: { ...item, quantity } });
      announce('Producto quitado.');
      touchCart();
      if (focusedLine) requestAnimationFrame(() => document.getElementById('cart-undo')?.focus());
    } catch (error) {
      if (draft) setDraft(id, draft);
      announce('No pudimos quitar el producto. Vuelve a intentarlo.', true,
        error instanceof NetworkError ? () => void remove(group, item) : undefined);
    } finally {
      mutation.current = false;
      setRemoving('');
    }
  }

  async function undo() {
    if (!removed || !session || mutation.current || navigation.current) return;
    mutation.current = true;
    const { group, item } = removed;
    setRemoving(item.productId);
    try {
      await apiRequest(`/customer/cart/items/${item.productId}`, { quantity: item.quantity },
        session.meta.csrfToken, 'PUT');
      updateCart((rows) => rows.some((row) => row.producerId === group.producerId)
        ? rows.map((row) => row.producerId === group.producerId ? { ...row, items: [...row.items, item] } : row)
        : [...rows, { ...group, items: [item] }]);
      setRemoved(undefined);
      touchCart();
      announce('Producto devuelto al carrito');
      requestAnimationFrame(() => document.getElementById(`cart-${item.productId}-line`)?.focus());
    } catch {
      announce('No pudimos devolver el producto. Comprueba su disponibilidad.', true);
    } finally {
      mutation.current = false;
      setRemoving('');
    }
  }

  async function refresh() {
    if (navigation.current || mutation.current || saves.current.size) return;
    mutation.current = true;
    setRefreshing(true);
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current.clear();
    try {
      const dirty = (cart ?? []).flatMap(({ items }) => items).filter((item) => {
        const draft = queue.current[item.productId];
        return draft && item.product?.availability === 'available' && selection(item, draft.value)?.valid;
      });
      const saved = await Promise.all(dirty.map(save));
      const latest = cartSchema.parse(await apiRequest('/customer/cart')).data;
      committed.current.clear();
      uncertain.current.clear();
      const currentIds = new Set(latest.flatMap(({ items }) => items.map(({ productId }) => productId)));
      for (const id of Object.keys(queue.current)) if (!currentIds.has(id)) setDraft(id);
      setLocal(latest);
      if (saved.every(Boolean)) announce('Carrito actualizado');
    } catch (error) {
      announce('No pudimos actualizar el carrito. Inténtalo de nuevo.', true,
        error instanceof NetworkError ? () => void refresh() : undefined);
    } finally {
      mutation.current = false;
      setRefreshing(false);
    }
  }

  const locked = !!(reviewing || removing || refreshing);
  return (
    <>
      <ScreenLead title="Mi carrito" lead="Confirma cada finca por separado." />
      <PurchaseSteps current="cart" />
      {removed && <div className="purchase-undo">
        <p role="status">Producto quitado del carrito</p>
        <PixelButton type="button" id="cart-undo" icon="previous" variant="secondary" disabled={locked} onClick={() => void undo()}>Deshacer</PixelButton>
        <PixelButton type="button" icon="hide" variant="ghost" disabled={locked} onClick={() => setRemoved(undefined)}>Cerrar</PixelButton>
      </div>}
      {error && !cart ? <>
        <p className="form-error" role="alert">{error}</p>
        <PixelButton icon="refresh" onClick={reload}>Reintentar</PixelButton>
      </> : !cart ? <ScreenSkeleton label="Cargando carrito…" kind="list" wake />
        : cart.length === 0 ? <EmptyState title="Tu carrito está vacío"
          action={<PixelLink icon="catalog" variant="primary" href="/productos">Ir al mercado</PixelLink>} />
          : <>
            <div className="cart-tools">
              <PixelButton icon="refresh" disabled={locked} onClick={() => void refresh()}>Actualizar carrito</PixelButton>
            </div>
            {cart.map((group) => (
              <section className="cart-group" key={group.producerId} aria-labelledby={`cart-group-${group.producerId}`}>
                <h2 id={`cart-group-${group.producerId}`}>{group.businessName ?? 'Catálogo no disponible'}</h2>
                <div className="cart-lines">
                  {group.items.map((item) => <CartLine key={item.productId} item={item}
                    draft={drafts[item.productId]} locked={locked} onEdit={(value) => edit(item, value)}
                    onSave={() => void save(item)} onRemove={() => void remove(group, item)} />)}
                </div>
                <CartSummary group={group} drafts={drafts} reviewing={reviewing === group.producerId}
                  locked={locked} onReview={() => void review(group)} />
              </section>
            ))}
          </>}
    </>
  );
}
