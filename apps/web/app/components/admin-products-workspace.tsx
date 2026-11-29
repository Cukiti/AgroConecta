'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { productVisibilityInputSchema, type ProductPrivate } from '@agroconecta/contracts';
import { AdminPagination, adminProductListSchema } from './admin-controls';
import { apiRequest, ApiError, useAuth } from './auth-provider';
import { CatalogPhoto } from './catalog-photo';
import { formatMoney } from './format';
import { PixelButton, PixelLink } from './pixel-controls';
import { PixelIcon } from './pixel-icon';
import { productStates } from './product-editor';
import { ScreenLead } from './screen-lead';
import { EmptyState, Modal, StatusChip } from './ui';
import { useRemote, WorkspaceAccess } from './workspace-access';

function ModerationDialog({ product, close, updated }: { product: ProductPrivate; close: () => void; updated: (message: string) => void }) {
  const { session } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const reasonField = useRef<HTMLTextAreaElement>(null);
  const hiding = !product.hiddenReason;
  const action = hiding ? 'Ocultar producto' : 'Retirar moderación';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !session) return;
    const reason = reasonField.current?.value.trim();
    const input = productVisibilityInputSchema.safeParse({ version: product.version, hidden: hiding, ...(reason ? { reason } : {}) });
    if (!input.success) {
      setError('Indica un motivo de hasta 1000 caracteres.');
      reasonField.current?.focus();
      return;
    }
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/admin/products/${product.id}/visibility`, input.data, session.meta.csrfToken, 'PATCH');
      updated(hiding ? 'Producto ocultado y evento registrado.' : 'Moderación retirada y evento registrado.');
    } catch (failure) {
      setError(failure instanceof ApiError && failure.status === 409
        ? 'El producto cambió. Cierra el diálogo y actualiza la lista antes de volver a moderarlo.'
        : 'No se pudo cambiar la visibilidad del producto. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={action} open guarded onDismiss={() => { if (!busy) close(); }}>
      <p><strong>{product.name}</strong> · {product.producer.businessName}</p>
      {hiding ? <p>El producto saldrá del mercado y el motivo quedará en el registro de moderación.</p>
        : <p>El producto volverá al mercado si cumple las reglas de publicación.</p>}
      <form onSubmit={(event) => void submit(event)} aria-busy={busy}>
        {hiding && <div className="field">
          <label htmlFor="admin-product-reason">Motivo para ocultar</label>
          <textarea ref={reasonField} id="admin-product-reason" aria-required="true" maxLength={1000} disabled={busy}
            aria-invalid={error ? true : undefined} aria-describedby={error ? 'admin-product-error' : undefined} onChange={() => setError('')} />
        </div>}
        {error && <p id="admin-product-error" className="form-error" role="alert">{error}</p>}
        <div className="admin-dialog-actions">
          <PixelButton icon="previous" variant="secondary" type="button" disabled={busy} onClick={close}>Cancelar</PixelButton>
          <PixelButton icon={hiding ? 'hide' : 'view'} variant={hiding ? 'danger' : 'primary'} type="submit" disabled={busy}
            pixelState={busy ? 'pending' : 'idle'}>{action}</PixelButton>
        </div>
      </form>
    </Modal>
  );
}

function ProductsList({ initialProducer, initialHidden }: { initialProducer: string; initialHidden: string }) {
  const [page, setPage] = useState(1);
  const [hidden, setHidden] = useState(initialHidden);
  const [deleted, setDeleted] = useState(initialHidden ? 'false' : '');
  const [producer, setProducer] = useState(initialProducer);
  const [selected, setSelected] = useState<ProductPrivate>();
  const [notice, setNotice] = useState('');
  const params = new URLSearchParams({ page: String(page), pageSize: '10' });
  if (hidden) params.set('hidden', hidden);
  if (deleted) params.set('deleted', deleted);
  if (producer) params.set('producerId', producer);
  const { data, error, reload } = useRemote(`/admin/products?${params}`, adminProductListSchema);
  const focusAfterChange = useRef<{ product: string; list: typeof data } | undefined>(undefined);
  const finishMessage = useRef<HTMLParagraphElement>(null);
  if (data && page > Math.max(1, data.meta.totalPages)) setPage(Math.max(1, data.meta.totalPages));
  useEffect(() => {
    const focus = focusAfterChange.current;
    if (!focus || !data || focus.list === data) return;
    focusAfterChange.current = undefined;
    if (document.activeElement === document.body) {
      const equivalent = document.getElementById(`admin-product-actions-${focus.product}`);
      (equivalent ?? finishMessage.current)?.focus();
    }
  }, [data]);

  return (
    <>
      <ScreenLead title="Moderación de productos" lead="Revisa la visibilidad de los productos en el mercado." />
      <div className="admin-filters" role="group" aria-label="Filtrar productos">
        <div className="field"><label htmlFor="admin-product-hidden">Ocultación</label>
          <select id="admin-product-hidden" value={hidden} onChange={(event) => { setHidden(event.target.value); setPage(1); }}>
            <option value="">Todos</option><option value="true">Ocultos</option><option value="false">Sin ocultación</option>
          </select>
        </div>
        <div className="field"><label htmlFor="admin-product-deleted">Baja</label>
          <select id="admin-product-deleted" value={deleted} onChange={(event) => { setDeleted(event.target.value); setPage(1); }}>
            <option value="">Todos</option><option value="true">Dados de baja</option><option value="false">Sin baja</option>
          </select>
        </div>
        <PixelButton icon="refresh" onClick={reload}>Actualizar lista</PixelButton>
      </div>
      {producer && <p className="admin-producer-filter notice">
        {data?.data[0]?.producer.businessName ?? 'Mostrando productos de la finca seleccionada.'}
        <PixelButton icon="refresh" variant="secondary" onClick={() => { setProducer(''); setPage(1); }}>Quitar filtro de productor</PixelButton>
      </p>}
      {notice && <p className="notice" role="status" tabIndex={-1} ref={finishMessage}>{notice}</p>}
      {error ? <p role="alert">{error} <PixelButton icon="refresh" onClick={reload}>Reintentar</PixelButton></p>
        : !data ? <p role="status">Cargando productos…</p>
        : !data.data.length ? <EmptyState title="Sin resultados"><p>No hay productos con estos filtros.</p></EmptyState>
        : <>
          <table className="admin-table" role="table" aria-label="Productos registrados">
            <thead role="rowgroup"><tr role="row">
              {['Producto', 'Productor', 'Precio', 'Estado', 'Acciones'].map((column) => <th scope="col" role="columnheader" key={column}>{column}</th>)}
            </tr></thead>
            <tbody role="rowgroup">{data.data.map((product) => <tr key={product.id} role="row">
              <th scope="row" role="rowheader"><div className="admin-item-name">
                <div className="admin-avatar"><CatalogPhoto path={product.coverImage.url} fallback={<PixelIcon name="catalog" />} /></div>
                <div><strong>{product.name}</strong><p>{product.category.label}</p></div>
              </div></th>
              <td role="cell" data-label="Productor">{product.producer.businessName}</td>
              <td role="cell" data-label="Precio">{formatMoney(product.price)}<small>por {product.unit.label}</small></td>
              <td role="cell"><StatusChip tone={product.hiddenReason ? 'danger' : product.derivedVisibility === 'public' ? 'success' : 'neutral'}>
                {product.hiddenReason && !product.deletedAt ? 'Oculto por moderación' : productStates[product.derivedVisibility]}
              </StatusChip>{product.hiddenReason && <small>Motivo de moderación: {product.hiddenReason}</small>}</td>
              <td role="cell"><details className="inventory-menu admin-action-menu">
                <summary id={`admin-product-actions-${product.id}`} aria-label={`Acciones de ${product.name}`}><span aria-hidden="true">⋯</span></summary>
                <div className="inventory-menu-actions">
                  {product.derivedVisibility === 'public' && <PixelLink icon="view" href={`/productos/${product.id}`}>Ver producto</PixelLink>}
                  <PixelLink icon="review" href={`/admin/productores/${product.producerId}`}>Revisar productor</PixelLink>
                  {!product.deletedAt && (!product.hiddenAt || product.hiddenReason) && <PixelButton type="button"
                    icon={product.hiddenReason ? 'view' : 'hide'} variant={product.hiddenReason ? 'secondary' : 'danger-outline'}
                    onClick={(event) => {
                      const menu = event.currentTarget.closest('details');
                      if (menu) { menu.open = false; menu.querySelector('summary')?.focus(); }
                      setNotice('');
                      setSelected(product);
                    }}>{product.hiddenReason ? 'Retirar moderación' : 'Ocultar'}</PixelButton>}
                </div>
              </details></td>
            </tr>)}</tbody>
          </table>
          <AdminPagination page={page} totalPages={data.meta.totalPages} setPage={setPage} />
        </>}
      {selected && <ModerationDialog product={selected} close={() => setSelected(undefined)} updated={(message) => {
        focusAfterChange.current = { product: selected.id, list: data };
        setSelected(undefined); setNotice(message); reload();
      }} />}
    </>
  );
}

export function AdminProductsWorkspace({ initialProducer, initialHidden }: { initialProducer: string; initialHidden: string }) {
  return <main id="contenido" tabIndex={-1} className="account-main admin-main">
    <WorkspaceAccess role="admin"><ProductsList initialProducer={initialProducer} initialHidden={initialHidden}
      key={`${initialProducer}:${initialHidden}`} /></WorkspaceAccess>
  </main>;
}
