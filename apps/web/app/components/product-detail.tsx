'use client';

import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { rememberSavedProduct, savedLogin } from '../lib/saved-intent';
import {
  z, favoriteListSchema, checkQuantitySelection, formatCents, presentationCount, presentationPlural,
  producerPublicSchema, productPublicSchema, productSummarySchema, purchaseSubtotal,
  purchaseUnitPrice, stepQuantity, type ProductPublic,
} from '@agroconecta/contracts';
import { catalogHref } from '../lib/catalog-query';
import { directCheckout, purchaseLogin } from '../lib/purchase-intent';
import { contactAllowsWhatsApp, dominicanPhone } from '../lib/public-phone';
import { apiRequest, ApiError, NetworkError, useAuth } from './auth-provider';
import { useFeedback, WakeNotice } from './app-feedback';
import { Breadcrumbs } from './breadcrumbs';
import { touchCart } from './cart-cue';
import { CatalogPhoto } from './catalog-photo';
import { formatMoney, pluralize } from './format';
import { HomeCarousel } from './home-carousel';
import { PixelButton, PixelLink } from './pixel-controls';
import { ProductCard, canOrder, presentationText } from './product-card';
import { ProductGallery } from './product-gallery';
import { PublicReviews } from './product-reviews';
import { QuantityStepper } from './quantity-stepper';
import { useShopping } from './shopping-access';
import { EmptyState, Skeleton, StatusChip } from './ui';
import { usePublicResource } from './use-public-resource';
import { VerifiedProducer } from './verified-producer';
import { RequestWholesale } from './wholesale-workspace';
import { LastUpdated, useRemote } from './workspace-access';
import type { PublicSnapshot } from '../lib/public-poller';

const productSchema = z.object({ data: productPublicSchema });
const producerSchema = z.object({ data: producerPublicSchema });
const relatedSchema = z.object({ data: z.array(productSummarySchema) });
const relativeTime = new Intl.RelativeTimeFormat('es-DO', { style: 'short' });
const number = new Intl.NumberFormat('es-DO');

function Availability({ status, updatedAt, reload }: PublicSnapshot<unknown> & { reload: () => void }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!updatedAt) return;
    const timestamp = updatedAt;
    function update() { setElapsed(Math.floor(Math.max(0, Date.now() - timestamp) / 1000)); }
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [updatedAt]);
  const label = {
    ready: elapsed >= 60 ? `Actualizado ${relativeTime.format(-Math.floor(elapsed / 60), 'minute')}`
      : elapsed > 1 ? `Actualizado hace ${elapsed} s` : 'Actualizado ahora',
    pending: 'Consultando disponibilidad…',
    offline: 'Sin conexión. Comprobaremos la disponibilidad al reconectar.',
    paused: 'Actualización en pausa. Comprobaremos la disponibilidad al volver a esta pestaña.',
    error: 'No pudimos actualizar la información. Reintenta antes de pedir.',
    not_found: '',
  }[status];
  return (
    <div className="detail-availability" data-state={status}>
      {status === 'ready' && <span className="detail-live-dot" aria-hidden="true" />}
      <span role={status === 'error' ? 'alert' : undefined}>{label}</span>
      {status !== 'ready' && status !== 'pending' && <LastUpdated value={updatedAt} />}
      <PixelButton icon="refresh" type="button" variant="ghost"
        aria-label={status === 'error' ? undefined : 'Actualizar disponibilidad'}
        pixelState={status === 'pending' ? 'pending' : 'idle'} onClick={reload} disabled={status === 'pending'}>
        {status === 'error' ? 'Reintentar' : null}
      </PixelButton>
    </div>
  );
}

function BuyingDock({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const dock = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = dock.current;
    if (!panel || !enabled) return;
    const root = document.documentElement;
    const viewport = window.visualViewport;
    function measure() {
      if (!panel) return;
      const keyboardOpen = viewport && viewport.scale === 1 && window.innerHeight - viewport.height > 140;
      if (keyboardOpen && !panel.dataset.keyboard) {
        panel.dataset.keyboard = 'open';
        const field = document.activeElement;
        if (field instanceof HTMLInputElement && panel.contains(field))
          requestAnimationFrame(() => field.scrollIntoView({ block: 'center', behavior: 'instant' }));
      } else if (!keyboardOpen) delete panel.dataset.keyboard;
      if (getComputedStyle(panel).position === 'fixed')
        root.style.setProperty('--detail-dock-height', `${Math.ceil(panel.getBoundingClientRect().height)}px`);
      else root.style.removeProperty('--detail-dock-height');
    }
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    const preferences = new MutationObserver(measure);
    preferences.observe(root, { attributes: true, attributeFilter: ['data-text-size'] });
    window.addEventListener('resize', measure);
    viewport?.addEventListener('resize', measure);
    measure();
    return () => {
      observer.disconnect();
      preferences.disconnect();
      window.removeEventListener('resize', measure);
      viewport?.removeEventListener('resize', measure);
      root.style.removeProperty('--detail-dock-height');
    };
  }, [enabled]);

  return <div ref={dock} className="detail-dock" data-purchasable={enabled || undefined}>{children}</div>;
}

function FavoriteButton({ productId }: { productId: string }) {
  const { session } = useAuth();
  const notify = useFeedback();
  const { data, error, reload } = useRemote('/customer/favorites', favoriteListSchema);
  const [busy, setBusy] = useState(false);
  const saved = data?.data.some((product) => product.id === productId) ?? false;
  async function toggle() {
    if (!session || busy) return;
    setBusy(true);
    try {
      await apiRequest(
        `/customer/favorites/${productId}`,
        {},
        session.meta.csrfToken,
        saved ? 'DELETE' : 'PUT',
      );
      reload();
      notify({ message: saved ? 'Producto quitado de Guardados.' : 'Producto guardado.', tone: 'success' });
    } catch (error) {
      notify({ message: 'No se pudo actualizar Guardados.', tone: 'danger',
        retry: error instanceof NetworkError ? () => void toggle() : undefined });
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PixelButton
        icon="save"
        type="button"
        className="secondary"
        disabled={busy}
        onClick={() => void toggle()}
      >
        {saved ? 'Quitar' : 'Guardar'}
      </PixelButton>
      {error ? (
        <PixelButton icon="refresh" type="button" className="secondary" onClick={reload}>
          Reintentar
        </PixelButton>
      ) : null}
    </>
  );
}

function BuyPanel({ product, status, updatedAt, reload, initialQuantity, enabled }: {
  product: ProductPublic;
  status: PublicSnapshot<unknown>['status'];
  updatedAt?: number;
  reload: () => void;
  initialQuantity?: string;
  enabled: boolean;
}) {
  const { session, loading } = useAuth();
  const notify = useFeedback();
  const router = useRouter();
  const submitting = useRef(false);
  const navigating = useRef(false);
  const saveButton = useRef<HTMLButtonElement>(null);
  const [navigationPending, startNavigation] = useTransition();
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState(initialQuantity);
  useEffect(() => {
    if (!navigationPending) navigating.current = false;
  }, [navigationPending]);
  const working = busy || navigationPending;
  const canBuy = enabled && !loading && (!session || session.data.role === 'client');
  const current = status === 'ready';
  const blocked = !canOrder(product);
  const soldOut = product.availability === 'sold_out';
  const low = !blocked && Number(product.stock) <= Math.max(5, Number(product.minimumQuantity ?? 1));
  const minimum = product.minimumQuantity ??
    (product.unit.quantityScale === 3 && Number(product.stock) < 1 ? product.stock : '1');
  const quantity = draft ?? (blocked ? '' : minimum);
  const selection = checkQuantitySelection(quantity, product.stock, product.unit.quantityScale, product.minimumQuantity);
  const selected = current && !blocked && selection.valid ? selection.quantity : undefined;
  const unitPrice = selected ? purchaseUnitPrice(product.price, product.wholesaleTiers, selected) : product.price;
  const total = selected ? formatMoney(formatCents(purchaseSubtotal(unitPrice, selected))) : '—';
  const unit = product.unit.label.toLocaleLowerCase('es-DO');
  const counted = product.presentation ? presentationPlural(product.presentation) : unit;
  const help = product.presentation
    ? `De ${minimum} a ${product.stock} ${counted}.`
    : product.unit.quantityScale === 0 ? 'Cantidades enteras.' : 'Hasta tres decimales.';
  let validation = '';
  if (current && blocked) validation = soldOut ? 'Este producto está agotado.'
    : 'Podrás pedirlo cuando el productor reponga existencias o ajuste el mínimo.';
  else if (current && !selection.valid) {
    if (!quantity.trim()) validation = 'Escribe la cantidad que quieres pedir.';
    else if (/^0+(?:[.,]0+)?$/.test(quantity.trim())) validation = Number(minimum) > 1 && product.presentation
      ? `La cantidad debe ser mayor que cero. El mínimo es ${presentationCount(minimum, product.presentation)}.`
      : 'La cantidad debe ser mayor que cero.';
    else if (selection.reason === 'below_minimum')
      validation = `El mínimo es ${product.presentation ? presentationCount(minimum, product.presentation) : minimum + ' ' + unit}.`;
    else if (selection.reason === 'exceeds_stock') validation = `La cantidad supera el inventario. Quedan ${product.stock} ${counted}.`;
    else validation = product.unit.quantityScale === 0 ? 'Pide una cantidad entera.' : 'Introduce una cantidad con hasta tres decimales.';
  }

  function change(direction: 1 | -1) {
    return stepQuantity(quantity, direction, product.stock, product.unit.quantityScale, product.minimumQuantity);
  }

  function navigate(href: string) {
    navigating.current = true;
    startNavigation(() => router.push(href));
  }

  function buy() {
    if (!selected || submitting.current || navigating.current) return;
    const item = { producerId: product.producerId, productId: product.id, quantity: selected };
    navigate(session ? directCheckout(item) : purchaseLogin({ ...item, action: 'buy' }));
  }

  async function save() {
    if (!selected || submitting.current || navigating.current) return;
    const item = { producerId: product.producerId, productId: product.id, quantity: selected };
    if (!session) {
      navigate(purchaseLogin({ ...item, action: 'cart' }));
      return;
    }
    submitting.current = true;
    setBusy(true);
    try {
      await apiRequest(`/customer/cart/items/${product.id}`, { quantity: selected }, session.meta.csrfToken, 'PUT');
      touchCart();
      notify({ message: 'Cantidad guardada en tu carrito.', tone: 'success' });
    } catch (error) {
      notify({
        tone: 'danger',
        retry: error instanceof NetworkError ? () => saveButton.current?.click() : undefined,
        message: error instanceof ApiError && [400, 404].includes(error.status)
          ? 'No se pudo agregar. Comprueba la cantidad y las existencias.'
          : 'No pudimos guardar la cantidad. Comprueba tu sesión y vuelve a intentarlo.',
      });
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  const province = product.producer.location;
  return (
    <section className="detail-purchase" aria-labelledby="detail-title">
      <div className="detail-tags">
        <StatusChip tone={soldOut ? 'danger' : blocked || low ? 'warning' : 'success'}>
          {soldOut ? 'Agotado' : blocked ? 'Mínimo insuficiente' : low ? 'Pocas unidades' : 'Disponible'}
        </StatusChip>
        <StatusChip>{product.category.label}</StatusChip>
      </div>
      <h1 id="detail-title">{product.name}</h1>
      <p className="detail-byline">Cultivado por <PixelLink icon="producers" href={`/productores/${product.producerId}`}>
        {product.producer.businessName} <VerifiedProducer />
      </PixelLink>{province ? ` · ${province}` : ''}</p>
      <p className="detail-unit-price"><strong>{formatMoney(unitPrice)}</strong> / {unit}</p>
      <p>{presentationText(product)}</p>
      {!!product.wholesaleTiers?.length && (
        <details className="detail-volume">
          <summary>Precios por volumen</summary>
          <ul>
            {product.wholesaleTiers.map((tier) => <li key={tier.minimum}>
              Desde {product.presentation ? presentationCount(tier.minimum, product.presentation) : tier.minimum}
              {' · '}{formatMoney(tier.price)} por {unit}
              {' · '}{number.format(Math.round((1 - Number(tier.price) / Number(product.price)) * 1000) / 10)} % de descuento
            </li>)}
          </ul>
        </details>
      )}
      <div className="detail-stock">
        <p data-testid="product-stock" data-stock={product.stock}>
          {soldOut ? 'Agotado.' : <>Disponible: <strong>{product.presentation
            ? presentationCount(product.stock, product.presentation) : pluralize(product.stock, unit)}</strong>.</>}
        </p>
        <span aria-hidden="true" className="detail-stock-meter" data-level={soldOut ? 'empty' : low || blocked ? 'low' : 'full'} />
      </div>
      <Availability status={status} updatedAt={updatedAt} reload={reload} />
      <BuyingDock enabled={canBuy && !blocked}>
        <div className="detail-quantity">
          <label htmlFor="quantity">Cantidad en {counted}</label>
          <QuantityStepper
            decrease={{ disabled: working || !current || blocked || change(-1) === quantity, onClick: () => setDraft(change(-1)) }}
            increase={{ disabled: working || !current || blocked || change(1) === quantity, onClick: () => setDraft(change(1)) }}>
            <input id="quantity" type="text" inputMode={product.unit.quantityScale === 0 ? 'numeric' : 'decimal'}
              value={quantity} onChange={(event) => setDraft(event.target.value)} maxLength={15}
              disabled={!current || blocked} readOnly={working} aria-invalid={current && !!quantity && !selection.valid}
              aria-describedby={validation ? 'quantity-help quantity-status' : 'quantity-help'} />
          </QuantityStepper>
        </div>
        <div className="detail-total"><span>Total</span><output htmlFor="quantity">{total}</output></div>
        {validation && <p className="detail-quantity-status" id="quantity-status" role="status">{validation}</p>}
        {canBuy && <div className="detail-purchase-actions">
          <PixelButton icon="confirm-state" type="button" disabled={!selected || working} onClick={buy}>Comprar ahora</PixelButton>
          <PixelButton ref={saveButton} icon="add-product" type="button" variant="accent" disabled={!selected || working}
            aria-busy={busy} onClick={() => void save()}>Agregar al carrito</PixelButton>
        </div>}
      </BuyingDock>
      <p className="detail-delivery">Retiro en finca o entrega según el productor.</p>
      <p id="quantity-help" className="detail-help">{blocked && product.presentation
        ? `Mínimo: ${presentationCount(minimum, product.presentation)}. Disponibles: ${presentationCount(product.stock, product.presentation)}.`
        : help} La selección no reserva existencias.</p>
      {enabled && !loading && session && !canBuy && <p>Para comprar necesitas una cuenta de cliente.</p>}
      {canBuy && !loading && <div className="detail-account-actions">
        {session ? <><PixelLink icon="catalog" href="/carrito">Ver carrito</PixelLink><FavoriteButton productId={product.id} /></>
          : <PixelLink icon="save" href={savedLogin(product.id)} onNavigate={() => rememberSavedProduct(product.id)}>Guardar</PixelLink>}
      </div>}
    </section>
  );
}

function DetailFarm({ product }: { product: ProductPublic }) {
  const url = `/productores/${product.producerId}`;
  const { data } = useRemote(`/producers/${product.producerId}`, producerSchema);
  const farm = data?.data;
  const location = farm?.location ?? product.producer.location;
  const name = farm?.businessName ?? product.producer.businessName;
  const initials = name.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join('').toLocaleUpperCase('es-DO');
  const contact = farm?.publicContact ?? '';
  const international = dominicanPhone(contact);
  return (
    <section className="detail-farm" aria-labelledby="detail-farm-name">
      <div className="detail-farm-photo" aria-hidden="true">
        <CatalogPhoto path={farm?.photo?.url} cover fallback={<span>{initials}</span>} />
      </div>
      <div>
        <h2 id="detail-farm-name">{name} <VerifiedProducer /></h2>
        {location && <p>{location}</p>}
        {!!farm?.ratingCount && <p><span aria-hidden="true">★ </span>{number.format(farm.ratingAverage ?? 0)} de 5 · {pluralize(farm.ratingCount, 'valoración', 'valoraciones')}</p>}
      </div>
      <div className="detail-farm-actions">
        <PixelLink icon="producers" href={url}>Ver perfil</PixelLink>
        {international && <>
          {contactAllowsWhatsApp(contact) &&
            <a className="btn btn-secondary" href={`https://wa.me/${international}`} target="_blank" rel="noreferrer">WhatsApp</a>}
          <a className="btn btn-secondary" href={`tel:+${international}`}>Llamar</a>
        </>}
        {contact && !international && <p>{contact}</p>}
      </div>
    </section>
  );
}

function RelatedProducts({ product, returnTo }: { product: ProductPublic; returnTo: string }) {
  const { data, error, reload } = useRemote(`/producers/${product.producerId}/products?pageSize=9`, relatedSchema);
  const related = data?.data.filter((item) => item.id !== product.id).slice(0, 8);
  if (data && !related?.length) return null;
  return (
    <section className="detail-related" aria-labelledby="detail-related-title">
      <h2 id="detail-related-title">Más de esta finca</h2>
      {error ? <div className="notice"><p role="alert">No pudimos cargar más productos de la finca.</p>
        <PixelButton type="button" icon="refresh" onClick={reload}>Reintentar</PixelButton></div>
        : related ? <HomeCarousel label="Más de esta finca" className="fresh-carousel" indicators
          items={related.map((item) => ({
            id: item.id,
            content: <ProductCard product={item} businessName={product.producer.businessName}
              producerLocation={product.producer.location} returnTo={returnTo} />,
          }))} />
        : <Skeleton height="8rem" />}
    </section>
  );
}

export function PublicProduct({ id, initialQuantity, returnTo = '/productos' }: {
  id: string;
  initialQuantity?: string;
  returnTo?: string;
}) {
  const resource = usePublicResource(`/products/${id}`, productSchema);
  const shopping = useShopping().data?.data.enabled === true;
  const product = resource.data?.data;
  const fromFarm = returnTo.startsWith('/productores/');
  return (
    <>
      <Breadcrumbs items={[{ href: returnTo, label: fromFarm ? 'Finca' : 'Productos' }, ...(product ? [{
        label: product.category.label, href: catalogHref({ categoryId: product.category.code }),
      }] : [])]} current={product?.name} />
      {resource.status === 'not_found' ? (
        <section className="detail-error">
          <h1>Producto no disponible</h1>
          <EmptyState title="Este producto ya no está en el mercado" action={
            <PixelLink icon={fromFarm ? 'producers' : 'catalog'} variant="primary" href={returnTo}>
              {fromFarm ? 'Volver a la finca' : 'Volver a productos'}
            </PixelLink>
          } />
          <PixelLink icon="producers" href="/productores">Ver productores</PixelLink>
          <PixelButton icon="refresh" className="secondary" onClick={resource.reload}>Reintentar</PixelButton>
        </section>
      ) : !product ? (
        <section className="detail-error">
          {resource.status === 'pending' ? <div className="detail-layout" role="status">
            <WakeNotice />
            <span className="visually-hidden">Cargando detalle…</span>
            <Skeleton height="clamp(13rem, 42vw, 32rem)" /><Skeleton height="13rem" />
          </div> : <><h1>Detalle de producto</h1>
            <Availability status={resource.status} reload={resource.reload} /></>}
        </section>
      ) : (
        <>
          <div className="detail-layout">
            <ProductGallery key={product.id} product={product} />
            <BuyPanel key={product.id} product={product} status={resource.status} updatedAt={resource.updatedAt}
              reload={resource.reload} enabled={shopping} initialQuantity={initialQuantity} />
            <div className="detail-description">
              <h2>Sobre el producto</h2>
              <p className="public-description">{product.description}</p>
              <DetailFarm product={product} />
              {shopping && resource.status === 'ready' && <RequestWholesale product={product} />}
            </div>
          </div>
          {shopping && <PublicReviews productId={product.id} />}
          {shopping && <RelatedProducts product={product} returnTo={returnTo} />}
        </>
      )}
    </>
  );
}
