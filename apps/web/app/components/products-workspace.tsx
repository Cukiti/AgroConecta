'use client';
import { formatMoney, pluralize } from './format';
import { QuantityStepper } from './quantity-stepper';
import { Modal, StatusChip } from './ui';
import { confirmAction } from './confirm-action';
import { PixelButton, PixelLink } from './pixel-controls';

import { useState, type FormEvent } from 'react';
import {
  productPrivateSchema,
  stockSchema,
  validateQuantityForScale,
  z,
  type ProductPrivate,
} from '@agroconecta/contracts';
import { apiRequest, ApiError, useAuth } from './auth-provider';
import { ScreenLead } from './screen-lead';
import { CatalogPhoto } from './catalog-photo';
import { PixelIcon } from './pixel-icon';
import { WorkspaceAccess, producerStates, useRemote } from './workspace-access';
import { ProductEditor } from './product-editor';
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
    <form className="inventory-stock" onSubmit={submit} aria-busy={busy} noValidate>
      <div className="field">
        <label className="visually-hidden" htmlFor={`stock-${product.id}`}>Cantidad disponible de {product.name}</label>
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
            aria-describedby={error ? `stock-error-${product.id}` : undefined}
          />
        </QuantityStepper>
      </div>
      {error && (
        <p role="alert" className="form-error" id={`stock-error-${product.id}`}>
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
  onEdit,
}: {
  product: ProductPrivate;
  canWrite: boolean;
  busy: string;
  onRemove: (product: ProductPrivate) => void;
  onChanged: (notice: string) => void;
  onEdit: (product: ProductPrivate) => void;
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
    <article className="inventory-row" data-product-id={product.id}>
      <div className="inventory-name">
        <div className="producer-thumb"><CatalogPhoto path={product.images[0]?.url}
          fallback={<PixelIcon name="catalog" />} /></div>
        <div><h3>{product.name}</h3><p>{presentationLine(product)}</p></div>
      </div>
      <p className="inventory-price"><strong>{formatMoney(product.price)}</strong></p>
      <div className="inventory-quantity">
        <p className={writable ? 'visually-hidden' : undefined}>Cantidad disponible: {product.stock}</p>
        {writable && <StockForm key={`${product.id}:${product.version}`} product={product}
          done={() => onChanged('Cantidad disponible actualizada.')} />}
      </div>
      <div className="inventory-status">
        <StatusChip tone={listingTone[listingLabel(product)]}>{listingLabel(product)}</StatusChip>
        {product.hiddenReason && <p>Motivo de moderación: {product.hiddenReason}</p>}
        {error && <p role="alert" className="form-error">{error}</p>}
      </div>
      <details className="inventory-menu">
        <summary aria-label={`Acciones de ${product.name}`}>⋯</summary>
        <div className="inventory-menu-actions">
        {product.derivedVisibility === 'public' && (
          <PixelLink
            icon="view"
            href={`/productos/${product.id}`}
            aria-label={`Ver en el mercado, ${product.name}`}
          >
            Ver en el mercado
          </PixelLink>
        )}
        <PixelButton type="button" icon={writable ? 'edit' : 'view'} variant="ghost" onClick={() => onEdit(product)}>
          {writable ? 'Editar producto' : 'Consultar producto'}
        </PixelButton>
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
      </details>
    </article>
  );
}
function ProductsList() {
  const { session, refresh } = useAuth();
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<ProductPrivate>();
  const [dirty, setDirty] = useState(false);
  const [editorBusy, setEditorBusy] = useState(false);
  const {
    data,
    error: loadError,
    reload,
  } = useRemote(`/producer/products?page=${page}&pageSize=10`, listSchema);
  const canWrite = ['pending', 'approved'].includes(session!.data.producerStatus ?? '');
  async function closeEditor() {
    if (editorBusy) return;
    if (dirty && !await confirmAction('¿Descartar los cambios de este producto?', 'Descartar cambios')) return;
    setDirty(false);
    setEditing(undefined);
  }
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
        title="Mis productos"
        lead="Público, privado o agotado."
      >
        {canWrite ? (
          <PixelLink icon="add-product" className="button" href="/productor/productos/nuevo">
            Nuevo producto
          </PixelLink>
        ) : (
          <PixelLink icon="account" className="secondary" href="/cuenta">
            Mi cuenta
          </PixelLink>
        )}
      </ScreenLead>
      {!canWrite && (
        <p className="notice" role="status">
          {session!.data.producerStatus && session!.data.producerStatus in producerStates
            ? `El estado de tu cuenta es ${producerStates[session!.data.producerStatus]}. `
            : ''}
          No puedes añadir ni editar mercancía. Puedes consultar los productos que ya guardaste.
        </p>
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
      <section className="producer-panel inventory-panel">
        <h2>Productos registrados</h2>
        {loadError ? (
          <p role="alert">{loadError}</p>
        ) : !data ? (
          <p role="status">Cargando productos…</p>
        ) : (
          <>
            <p>{pluralize(data.meta.total, 'producto')} en la lista.</p>
            {!data.data.length && <p>No hay productos en esta página.</p>}
              <div className="inventory-grid">
                {data.data.length > 0 && <div className="inventory-head" aria-hidden="true">
                  <span>Producto</span><span>Precio</span><span>Existencias</span><span>Estado</span><span>Acciones</span>
                </div>}
                {data.data.map((product) => (
                  <ProducerCard
                    key={product.id}
                    product={product}
                    canWrite={canWrite}
                    busy={busy}
                    onRemove={(item) => void remove(item)}
                    onEdit={(item) => {
                      setDirty(false);
                      setEditing(item);
                    }}
                    onChanged={(notice) => {
                      setError('');
                      setNotice(notice);
                      reload();
                    }}
                  />
                ))}
              </div>
            {(data.meta.totalPages > 1 || page > 1) && <nav className="workspace-actions" aria-label="Paginación">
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
            </nav>}
          </>
        )}
        <PixelButton icon="refresh" className="secondary" onClick={reload}>
          Actualizar lista
        </PixelButton>
      </section>
      <Modal title={editing && canWrite && !editing.deletedAt ? 'Editar producto' : 'Consultar producto'}
        open={!!editing} guarded onDismiss={() => void closeEditor()} placement="end" className="inventory-drawer">
        {editing && <ProductEditor key={editing.id} initial={editing} inDrawer
          onDirtyChange={setDirty} onBusyChange={setEditorBusy} onSaved={reload}
          onClose={() => void closeEditor()} />}
      </Modal>
    </>
  );
}
export function ProductsWorkspace() {
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <WorkspaceAccess role="producer">
        <ProductsList />
      </WorkspaceAccess>
    </main>
  );
}
