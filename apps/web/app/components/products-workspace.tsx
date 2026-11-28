'use client';
import { formatMoney, pluralize } from './format';
import { QuantityStepper } from './quantity-stepper';
import { StatusChip } from './ui';
import { confirmAction } from './confirm-action';
import { PixelButton, PixelLink } from './pixel-controls';

import Image from 'next/image';
import { useState, type FormEvent } from 'react';
import {
  productPrivateSchema,
  stockSchema,
  validateQuantityForScale,
  z,
  type ProductPrivate,
} from '@agroconecta/contracts';
import { apiBase, apiRequest, ApiError, useAuth } from './auth-provider';
import { ScreenLead } from './screen-lead';
import { WorkspaceAccess, producerStates, useRemote } from './workspace-access';
import { ProductEditor, productStates } from './product-editor';
const detailSchema = z.object({ data: productPrivateSchema });
const listSchema = z.object({
  data: z.array(productPrivateSchema),
  meta: z.object({ page: z.number(), total: z.number(), totalPages: z.number() }),
});

function EditorLoader({ id }: { id: string }) {
  const { data, error, reload } = useRemote(`/producer/products/${id}`, detailSchema);
  if (error)
    return (
      <section className="account-card">
        <p role="alert">{error}</p>
        <PixelButton icon="refresh" onClick={reload}>
          Reintentar
        </PixelButton>
        <PixelLink icon="catalog" href="/productor/productos">
          Mis productos
        </PixelLink>
      </section>
    );
  return data ? (
    <ProductEditor key={data.data.id} initial={data.data} />
  ) : (
    <p role="status">Cargando producto…</p>
  );
}
export function ProductEditorWorkspace({ id }: { id?: string }) {
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <WorkspaceAccess role="producer">
        {id ? <EditorLoader id={id} /> : <ProductEditor />}
      </WorkspaceAccess>
    </main>
  );
}
function ModerationForm({ product, done }: { product: ProductPrivate; done: () => void }) {
  const { session, refresh } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const hidden = !product.hiddenReason;
  const action = hidden ? 'Ocultar' : 'Retirar la moderación de';
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim();
    setError('');
    if (hidden && (!reason || reason.length > 1000)) {
      setError('Indica un motivo de hasta 1000 caracteres.');
      return;
    }
    if (!await confirmAction(
      `¿${action} «${product.name}»?`,
      hidden ? 'Ocultar producto' : 'Retirar moderación',
      hidden ? 'danger' : 'primary',
    ))
      return;
    setBusy(true);
    try {
      await apiRequest(
        `/admin/products/${product.id}/visibility`,
        { version: product.version, hidden, ...(hidden ? { reason } : {}) },
        session!.meta.csrfToken,
        'PATCH',
      );
      done();
    } catch (failure) {
      setError(
        failure instanceof ApiError && failure.status === 409
          ? 'El producto cambió o ya no admite esta acción. Actualiza la lista y vuelve a revisarlo.'
          : 'No se pudo cambiar la visibilidad del producto.',
      );
      void refresh();
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} aria-busy={busy}>
      {hidden && <div className="field">
        <label htmlFor={`reason-${product.id}`}>Motivo para ocultar</label>
        <textarea
          id={`reason-${product.id}`}
          name="reason"
          maxLength={1000}
          required
          disabled={busy}
        />
      </div>}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <PixelButton
        icon={hidden ? 'hide' : 'view'}
        variant={hidden ? 'danger-outline' : 'primary'}
        pixelState={busy ? 'pending' : error ? 'error' : 'idle'}
        disabled={busy}
      >
        {hidden ? 'Ocultar producto' : 'Retirar moderación'}
      </PixelButton>
    </form>
  );
}
function presentationLine(product: ProductPrivate) {
  const name = product.presentation
    ? { unidad: 'Unidad', docena: 'Docena', caja: 'Caja', saco: 'Saco' }[product.presentation]
    : product.unit.label;
  return product.piecesPerPresentation
    ? `Presentación: ${name} · ${pluralize(product.piecesPerPresentation, 'pieza')}`
    : `Presentación: ${name}`;
}
function listingLabel(product: ProductPrivate) {
  if (product.deletedAt) return 'Dado de baja';
  if (product.hiddenReason) return 'Oculto por moderación';
  if (product.derivedVisibility !== 'public') return 'Privado';
  const belowMinimum =
    !!product.minimumQuantity &&
    /^[0-9]+$/.test(product.stock) &&
    BigInt(product.stock) < BigInt(product.minimumQuantity);
  if (product.availability === 'sold_out' || belowMinimum) return 'Agotado';
  return 'Público';
}
const listingTone = {
  'Dado de baja': 'danger',
  'Oculto por moderación': 'warning',
  Privado: 'neutral',
  Agotado: 'danger',
  Público: 'success',
} as const;
function bumpStock(current: string, direction: 1 | -1, scale: 0 | 3) {
  const trimmed = current.trim() || '0';
  try {
    const parsed = stockSchema.parse(trimmed);
    const [whole, fraction = ''] = parsed.split('.');
    let milli = BigInt(whole) * BigInt(1000) + BigInt(fraction.padEnd(3, '0').slice(0, 3));
    milli += BigInt(direction) * BigInt(1000);
    if (milli < BigInt(0)) milli = BigInt(0);
    const nextWhole = milli / BigInt(1000);
    const nextFrac = milli % BigInt(1000);
    if (scale === 0 || nextFrac === BigInt(0)) return nextWhole.toString();
    return `${nextWhole}.${nextFrac.toString().padStart(3, '0').replace(/0+$/, '')}`;
  } catch {
    return direction > 0 ? '1' : '0';
  }
}
function StockForm({ product, done }: { product: ProductPrivate; done: () => void }) {
  const { session, refresh } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [stock, setStock] = useState(product.stock);
  const scale = product.presentation ? 0 : product.unit.quantityScale;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const stockValue = stock.trim();
    setError('');
    try {
      validateQuantityForScale(stockValue, scale);
    } catch {
      setError(
        scale === 0
          ? 'Indica cuántas presentaciones completas tienes disponibles.'
          : 'Usa hasta tres decimales.',
      );
      return;
    }
    setBusy(true);
    try {
      await apiRequest(
        `/producer/products/${product.id}`,
        { version: product.version, stock: stockValue },
        session!.meta.csrfToken,
        'PATCH',
      );
      done();
    } catch (failure) {
      setError(
        failure instanceof ApiError && failure.status === 409
          ? 'El producto cambió. Actualiza la lista y vuelve a actualizar la cantidad disponible.'
          : 'No se pudo actualizar la cantidad disponible. Revisa la sesión e inténtalo de nuevo.',
      );
      void refresh();
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} aria-busy={busy}>
      <div className="field">
        <label htmlFor={`stock-${product.id}`}>Cantidad disponible de {product.name}</label>
        <QuantityStepper
          decrease={{
            'aria-label': `Restar a la cantidad disponible de ${product.name}`,
            disabled: busy || stock.trim() === '0',
            onClick: () => setStock((value) => bumpStock(value, -1, scale)),
          }}
          increase={{
            'aria-label': `Sumar a la cantidad disponible de ${product.name}`,
            disabled: busy,
            onClick: () => setStock((value) => bumpStock(value, 1, scale)),
          }}
        >
          <input
            id={`stock-${product.id}`}
            name="stock"
            value={stock}
            onChange={(event) => setStock(event.target.value)}
            inputMode={scale === 0 ? 'numeric' : 'decimal'}
            required
            disabled={busy}
            aria-invalid={error ? true : undefined}
          />
        </QuantityStepper>
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <PixelButton
        icon="save"
        pixelState={busy ? 'pending' : error ? 'error' : 'idle'}
        disabled={busy}
        aria-label={`Actualizar cantidad disponible de ${product.name}`}
      >
        Actualizar cantidad
      </PixelButton>
    </form>
  );
}
function ProducerCard({
  product,
  canWrite,
  busy,
  onRemove,
  onChanged,
}: {
  product: ProductPrivate;
  canWrite: boolean;
  busy: string;
  onRemove: (product: ProductPrivate) => void;
  onChanged: (notice: string) => void;
}) {
  const { session, refresh } = useAuth();
  const [hiding, setHiding] = useState(false);
  const [error, setError] = useState('');
  const writable = canWrite && !product.deletedAt;
  const hidden = !!product.hiddenAt;
  async function changeVisibility() {
    if (hiding || busy) return;
    if (
      !hidden && !await confirmAction(
        `¿Ocultar «${product.name}»? Dejará de verse en el mercado. Los pedidos ya hechos se conservan.`,
        'Ocultar producto',
      )
    )
      return;
    setHiding(true);
    setError('');
    try {
      await apiRequest(
        `/producer/products/${product.id}/visibility`,
        { version: product.version, hidden: !hidden },
        session!.meta.csrfToken,
        'PATCH',
      );
      onChanged(hidden
        ? 'El producto se mostró de nuevo en tu catálogo según el estado de tu cuenta.'
        : 'El producto quedó oculto y salió del mercado. Los pedidos ya hechos se conservan.');
    } catch (failure) {
      setError(
        failure instanceof ApiError && failure.status === 409
          ? 'El producto cambió. Actualiza la lista y vuelve a intentarlo.'
          : 'No se pudo cambiar la visibilidad del producto.',
      );
      void refresh();
    } finally {
      setHiding(false);
    }
  }
  return (
    <article className="public-card" data-product-id={product.id}>
      <Image
        src={`${apiBase}${product.images[0].url}?variant=thumbnail`}
        width={280}
        height={200}
        unoptimized
        alt={product.name}
        className="catalog-photo"
      />
      <h3>{product.name}</h3>
      <p>
        <strong>{formatMoney(product.price)}</strong>
      </p>
      <p>{presentationLine(product)}</p>
      <p>Cantidad disponible: {product.stock}</p>
      <StatusChip tone={listingTone[listingLabel(product)]}>{listingLabel(product)}</StatusChip>
      {product.hiddenReason && <p>Motivo de moderación: {product.hiddenReason}</p>}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="workspace-actions">
        {product.derivedVisibility === 'public' && (
          <PixelLink
            icon="view"
            href={`/productos/${product.id}`}
            aria-label={`Ver en el mercado, ${product.name}`}
          >
            Ver en el mercado
          </PixelLink>
        )}
        <PixelLink
          icon={writable ? 'edit' : 'view'}
          href={`/productor/productos/${product.id}/editar`}
        >
          {writable ? 'Editar producto' : 'Consultar producto'}
        </PixelLink>
        {writable && !product.hiddenReason && (
          <PixelButton
            icon={hidden ? 'view' : 'hide'}
            type="button"
            variant={hidden ? 'primary' : 'danger-outline'}
            pixelState={hiding ? 'pending' : 'idle'}
            disabled={hiding || !!busy}
            aria-label={`${hidden ? 'Mostrar' : 'Ocultar'} ${product.name}`}
            onClick={() => void changeVisibility()}
          >
            {hidden ? 'Mostrar en el mercado' : 'Ocultar'}
          </PixelButton>
        )}
        {writable && (
          <PixelButton
            icon="remove-product"
            type="button"
            pixelState={busy === product.id ? 'pending' : 'idle'}
            variant="danger-outline"
            disabled={!!busy || hiding}
            onClick={() => onRemove(product)}
          >
            Dar de baja
          </PixelButton>
        )}
      </div>
      {writable && (
        <StockForm
          key={`${product.id}:${product.version}`}
          product={product}
          done={() => onChanged('Cantidad disponible actualizada.')}
        />
      )}
    </article>
  );
}
function ProductsList({ admin, initialProducer }: { admin: boolean; initialProducer: string }) {
  const { session, refresh } = useAuth();
  const [page, setPage] = useState(1);
  const [hidden, setHidden] = useState('');
  const [deleted, setDeleted] = useState('');
  const [producer, setProducer] = useState(initialProducer);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const query = `?page=${page}&pageSize=10${admin && hidden ? `&hidden=${hidden}` : ''}${admin && deleted ? `&deleted=${deleted}` : ''}${admin && producer ? `&producerId=${producer}` : ''}`;
  const {
    data,
    error: loadError,
    reload,
  } = useRemote(`${admin ? '/admin/products' : '/producer/products'}${query}`, listSchema);
  const canWrite = ['pending', 'approved'].includes(session!.data.producerStatus ?? '');
  async function remove(product: ProductPrivate) {
    if (
      busy ||
      !await confirmAction(
        `¿Dar de baja «${product.name}»? Se retirará del catálogo y se conservará su registro.`,
        'Dar de baja',
      )
    )
      return;
    setBusy(product.id);
    setError('');
    setNotice('');
    try {
      await apiRequest(
        `/producer/products/${product.id}`,
        { version: product.version },
        session!.meta.csrfToken,
        'DELETE',
      );
      setNotice('Producto dado de baja.');
      reload();
    } catch (failure) {
      setError(
        failure instanceof ApiError && failure.status === 409
          ? 'El producto cambió. Actualiza la lista antes de volver a darlo de baja.'
          : 'No se confirmó la baja. El registro se conserva; revisa tu sesión.',
      );
      void refresh();
    } finally {
      setBusy('');
    }
  }
  return (
    <>
      <ScreenLead
        title={admin ? 'Moderación de productos' : 'Mis productos'}
        lead={admin ? 'Oculta para sacarlo del mercado.' : 'Público, privado o agotado.'}
      >
        {!admin && canWrite ? (
          <PixelLink icon="add-product" className="button" href="/productor/productos/nuevo">
            Nuevo producto
          </PixelLink>
        ) : (
          <PixelLink icon="account" className="secondary" href="/cuenta">
            Mi cuenta
          </PixelLink>
        )}
      </ScreenLead>
      {!admin && !canWrite && (
        <p className="notice" role="status">
          {session!.data.producerStatus && session!.data.producerStatus in producerStates
            ? `El estado de tu cuenta es ${producerStates[session!.data.producerStatus]}. `
            : ''}
          No puedes añadir ni editar mercancía. Puedes consultar los productos que ya guardaste.
        </p>
      )}
      {admin && (
        <section className="account-card">
          <h2>Filtrar productos</h2>
          <div className="field">
            <label htmlFor="hidden">Ocultación</label>
            <select
              id="hidden"
              value={hidden}
              onChange={(event) => {
                setHidden(event.target.value);
                setPage(1);
              }}
            >
              <option value="">Todos</option>
              <option value="true">Ocultos</option>
              <option value="false">Sin ocultación</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="deleted">Baja</label>
            <select
              id="deleted"
              value={deleted}
              onChange={(event) => {
                setDeleted(event.target.value);
                setPage(1);
              }}
            >
              <option value="">Todos</option>
              <option value="true">Dados de baja</option>
              <option value="false">Sin baja</option>
            </select>
          </div>
          {producer && (
            <p className="notice">
              Mostrando productos del productor seleccionado.{' '}
              <PixelButton
                icon="refresh"
                onClick={() => {
                  setProducer('');
                  setPage(1);
                }}
              >
                Quitar filtro de productor
              </PixelButton>
            </p>
          )}
          <PixelLink icon="review" href="/admin/productores">
            Revisar productores
          </PixelLink>
        </section>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      <section className="account-card">
        <h2>Productos registrados</h2>
        {loadError ? (
          <p role="alert">{loadError}</p>
        ) : !data ? (
          <p role="status">Cargando productos…</p>
        ) : (
          <>
            <p>{pluralize(data.meta.total, 'producto')} en la lista.</p>
            {!data.data.length && <p>No hay productos en esta página.</p>}
            {admin ? (
              <ul className="workspace-list">
                {data.data.map((product) => (
                  <li key={product.id}>
                    <h3>{product.name}</h3>
                    <div className="product-images">
                      {product.images.map((image, index) => (
                        <Image
                          key={image.id}
                          src={`${apiBase}${image.url}?variant=thumbnail`}
                          width={120}
                          height={100}
                          unoptimized
                          alt={`${product.name}, imagen ${index + 1}`}
                        />
                      ))}
                    </div>
                    <p>{product.description}</p>
                    <span>
                      {product.producer.businessName} · {product.category.label}
                    </span>
                    <span>
                      {formatMoney(product.price)} / {product.unit.label} · Disponible: {product.stock}{' '}
                      {product.availability === 'sold_out' ? '· Agotado' : ''}
                    </span>
                    <span className="badge">{product.hiddenReason ? 'Oculto por moderación' : productStates[product.derivedVisibility]}</span>
                    {product.hiddenReason && <p>Motivo de moderación: {product.hiddenReason}</p>}
                    {!product.deletedAt && (!product.hiddenAt || product.hiddenReason) && (
                      <ModerationForm
                        key={`${product.id}:${product.version}`}
                        product={product}
                        done={() => {
                          setNotice(product.hiddenReason ? 'Moderación retirada y evento registrado.' : 'Producto ocultado y evento registrado.');
                          reload();
                        }}
                      />
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="catalog-grid">
                {data.data.map((product) => (
                  <ProducerCard
                    key={product.id}
                    product={product}
                    canWrite={canWrite}
                    busy={busy}
                    onRemove={(item) => void remove(item)}
                    onChanged={(notice) => {
                      setError('');
                      setNotice(notice);
                      reload();
                    }}
                  />
                ))}
              </div>
            )}
            <nav className="workspace-actions" aria-label="Paginación">
              <PixelButton
                icon="previous"
                className="secondary"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                Anterior
              </PixelButton>
              <span>
                Página {page} · {data.meta.totalPages} páginas
              </span>
              <PixelButton
                icon="next"
                className="secondary"
                disabled={page >= data.meta.totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                Siguiente
              </PixelButton>
            </nav>
          </>
        )}
        <PixelButton icon="refresh" className="secondary" onClick={reload}>
          Actualizar lista
        </PixelButton>
      </section>
    </>
  );
}
export function ProductsWorkspace({
  admin = false,
  initialProducer = '',
}: {
  admin?: boolean;
  initialProducer?: string;
}) {
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <WorkspaceAccess role={admin ? 'admin' : 'producer'}>
        <ProductsList admin={admin} initialProducer={initialProducer} key={initialProducer} />
      </WorkspaceAccess>
    </main>
  );
}
