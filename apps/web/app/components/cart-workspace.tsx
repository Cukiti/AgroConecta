'use client';

import { useState } from 'react';
import {
  cartSchema,
  checkQuantitySelection,
  presentationPlural,
  presentationMoney,
  purchaseUnitPrice,
  purchaseSubtotal,
  formatCents,
  stepQuantity,
  type z,
} from '@agroconecta/contracts';
import { apiRequest, ApiError, useAuth } from './auth-provider';
import { touchCart } from './cart-cue';
import { PixelButton, PixelLink } from './pixel-controls';
import { ScreenLead } from './screen-lead';
import { useRemote } from './workspace-access';

type CartItem = z.output<typeof cartSchema>['data'][number]['items'][number];

function lineSubtotal({ product, quantity }: CartItem) {
  if (!product || !checkQuantitySelection(
    quantity, product.stock, product.unit.quantityScale, product.minimumQuantity,
  ).valid) return null;
  return purchaseSubtotal(purchaseUnitPrice(product.price, product.wholesaleTiers, quantity), quantity);
}

function CartLine({ item, reload }: { item: CartItem; reload: () => void }) {
  const { session } = useAuth();
  const [quantity, setQuantity] = useState(item.quantity);
  const [syncedQuantity, setSyncedQuantity] = useState(item.quantity);
  if (syncedQuantity !== item.quantity) {
    setSyncedQuantity(item.quantity);
    setQuantity(item.quantity);
  }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const product = item.product;
  const subtotal = lineSubtotal(item);
  const unitPrice = product && purchaseUnitPrice(product.price, product.wholesaleTiers, item.quantity);
  const available = product && product.availability === 'available';
  const selection = product
    ? checkQuantitySelection(
        quantity,
        product.stock,
        product.unit.quantityScale,
        product.minimumQuantity,
      )
    : undefined;
  const less =
    product &&
    stepQuantity(quantity, -1, product.stock, product.unit.quantityScale, product.minimumQuantity);
  const more =
    product &&
    stepQuantity(quantity, 1, product.stock, product.unit.quantityScale, product.minimumQuantity);

  async function change(remove: boolean, next = quantity) {
    if (busy || !session) return;
    if (!remove) {
      if (!product) return;
      const picked = checkQuantitySelection(
        next,
        product.stock,
        product.unit.quantityScale,
        product.minimumQuantity,
      );
      if (!picked.valid) {
        setQuantity(next);
        return;
      }
      next = picked.quantity;
      if (next === item.quantity) {
        setQuantity(next);
        return;
      }
    }
    setBusy(true);
    setError('');
    try {
      await apiRequest(
        `/customer/cart/items/${item.productId}`,
        remove ? {} : { quantity: next },
        session.meta.csrfToken,
        remove ? 'DELETE' : 'PUT',
      );
      touchCart();
      reload();
    } catch (failure) {
      setError(
        failure instanceof ApiError && [400, 404].includes(failure.status)
          ? 'Cambió la disponibilidad. Actualiza el carrito y revisa la cantidad.'
          : 'No pudimos actualizar el carrito. Comprueba tu sesión e inténtalo de nuevo.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="public-card">
      <h3>
        {product ? (
          <PixelLink icon="view" href={`/productos/${product.id}`}>
            {product.name}
          </PixelLink>
        ) : (
          'Producto fuera del catálogo'
        )}
      </h3>
      {product && (
        <p>
          {product.presentation
            ? `${presentationMoney(item.quantity, product.presentation, unitPrice!)} por ${product.unit.label}`
            : `RD$ ${unitPrice} / ${product.unit.label}`}
          {subtotal !== null && <> · Importe RD$ {formatCents(subtotal)}</>}
        </p>
      )}
      {available ? (
        <div className="field">
          <label htmlFor={`cart-${item.productId}`}>
            Cantidad de {product.name} (
            {product.presentation ? presentationPlural(product.presentation) : product.unit.label})
          </label>
          <div className="quantity-step">
            <PixelButton
              icon="previous"
              type="button"
              className="secondary"
              aria-label="Restar"
              disabled={busy || less === quantity}
              onClick={() => less && void change(false, less)}
            >
              −
            </PixelButton>
            <input
              id={`cart-${item.productId}`}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              inputMode={product.unit.quantityScale === 0 ? 'numeric' : 'decimal'}
              maxLength={15}
              disabled={busy}
              aria-invalid={!selection?.valid}
            />
            <PixelButton
              icon="next"
              type="button"
              className="secondary"
              aria-label="Sumar"
              disabled={busy || more === quantity}
              onClick={() => more && void change(false, more)}
            >
              +
            </PixelButton>
          </div>
          {!selection?.valid && (
            <p role="status">
              {selection?.reason === 'below_minimum'
                ? `El mínimo es ${product.minimumQuantity}.`
                : selection?.reason === 'exceeds_stock'
                  ? `Quedan ${product.stock}.`
                  : product.presentation
                    ? 'Pide una cantidad entera.'
                    : `Usa una cantidad válida para esta unidad. Hay ${product.stock} disponible.`}
            </p>
          )}
        </div>
      ) : (
        <p>
          {product ? 'Agotado' : 'No disponible'} · Cantidad guardada: {item.quantity}
        </p>
      )}
      <div className="workspace-actions">
        {available && (
          <PixelButton
            icon="save"
            disabled={busy || !selection?.valid || selection.quantity === item.quantity}
            onClick={() => void change(false)}
          >
            Guardar cantidad
          </PixelButton>
        )}
        <PixelButton
          icon="remove-product"
          className="secondary"
          disabled={busy}
          onClick={() => void change(true)}
        >
          Quitar del carrito
        </PixelButton>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </article>
  );
}

export function CartWorkspace() {
  const { data, error, reload } = useRemote('/customer/cart', cartSchema);
  const groups = data?.data.map((group) => {
    const subtotals = group.items.map(lineSubtotal);
    const subtotal = subtotals.every((value) => value !== null)
      ? subtotals.reduce((sum, value) => sum + value, BigInt(0))
      : null;
    return { ...group, subtotal };
  });
  const totals = groups?.map((group) => group.subtotal);
  const total = totals?.length && totals.every((value) => value !== null)
    ? totals.reduce((sum, value) => sum + value, BigInt(0))
    : null;
  return (
    <>
      <ScreenLead
        title="Mi carrito"
        lead="Confirma cada productor por separado."
      >
        <PixelLink icon="catalog" className="button" href="/productos">
          Ver el mercado
        </PixelLink>
      </ScreenLead>
      <div className="workspace-actions">
        <PixelButton icon="refresh" className="secondary" onClick={reload}>
          Actualizar carrito
        </PixelButton>
      </div>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : !data ? (
        <p role="status">Cargando carrito…</p>
      ) : data.data.length === 0 ? (
        <p role="status">Tu carrito está vacío. Elige un producto en el mercado y agrega una cantidad.</p>
      ) : (
        groups?.map((group) => (
          <section className="account-card" key={group.producerId}>
            <h2>{group.businessName ?? 'Catálogo no disponible'}</h2>
            <div className="catalog-grid">
              {group.items.map((item) => (
                <CartLine key={item.productId} item={item} reload={reload} />
              ))}
            </div>
            <div className="workspace-actions">
              {group.subtotal !== null ? (
                <>
                <p>Subtotal: RD$ {formatCents(group.subtotal)}</p>
                <PixelLink
                  icon="confirm-state"
                  className="button screen-save"
                  href={`/checkout/${group.producerId}`}
                >
                  Revisar compra
                </PixelLink>
                </>
              ) : (
                <p>Corrige las cantidades o quita los productos no disponibles para continuar.</p>
              )}
            </div>
          </section>
        ))
      )}
      {total !== null && <p><strong>Total de productos: RD$ {formatCents(total)}</strong></p>}
    </>
  );
}
