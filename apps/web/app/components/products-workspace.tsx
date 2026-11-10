'use client';
import { PixelButton, PixelLink } from './pixel-controls';

import Image from 'next/image';
import { useState, type FormEvent } from 'react';
import { productPrivateSchema, z, type ProductPrivate } from '@agroconecta/contracts';
import { apiBase, apiRequest, ApiError, useAuth } from './auth-provider';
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
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim();
    setError('');
    if (!reason || reason.length > 1000) {
      setError('Indica un motivo de hasta 1000 caracteres.');
      return;
    }
    if (!window.confirm(`¿Ocultar «${product.name}»? El producto y su inventario se conservarán.`))
      return;
    setBusy(true);
    try {
      await apiRequest(
        `/admin/products/${product.id}/visibility`,
        { version: product.version, hidden: true, reason },
        session!.meta.csrfToken,
        'PATCH',
      );
      done();
    } catch (failure) {
      setError(
        failure instanceof ApiError && failure.status === 409
          ? 'El producto cambió o ya no admite esta acción. Actualiza la lista y vuelve a revisarlo.'
          : 'No se pudo ocultar el producto. Revisa la sesión e inténtalo de nuevo.',
      );
      void refresh();
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} aria-busy={busy}>
      <div className="field">
        <label htmlFor={`reason-${product.id}`}>Motivo para ocultar</label>
        <textarea
          id={`reason-${product.id}`}
          name="reason"
          maxLength={1000}
          required
          disabled={busy}
        />
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <PixelButton
        icon="hide"
        pixelState={busy ? 'pending' : error ? 'error' : 'idle'}
        disabled={busy}
      >
        Ocultar producto
      </PixelButton>
    </form>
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
      !window.confirm(
        `¿Dar de baja «${product.name}»? Se retirará del catálogo y se conservará su registro.`,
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
      <div className="account-heading">
        <h1>{admin ? 'Moderación de productos' : 'Mis productos'}</h1>
        <PixelLink icon="account" href="/cuenta">
          Mi cuenta
        </PixelLink>
      </div>
      {!admin && canWrite && (
        <PixelLink icon="add-product" className="button" href="/productor/productos/nuevo">
          Nuevo producto
        </PixelLink>
      )}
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
            <p>{data.meta.total} productos encontrados.</p>
            {!data.data.length && <p>No hay productos en esta página.</p>}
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
                    DOP {product.price} / {product.unit.label} · Disponible: {product.stock}{' '}
                    {product.availability === 'sold_out' ? '· Agotado' : ''}
                  </span>
                  <span className="badge">{productStates[product.derivedVisibility]}</span>
                  {product.hiddenReason && <p>Motivo de moderación: {product.hiddenReason}</p>}
                  {admin ? (
                    <>
                      {!product.hiddenAt && !product.deletedAt && (
                        <ModerationForm
                          key={`${product.id}:${product.version}`}
                          product={product}
                          done={() => {
                            setNotice('Producto ocultado y evento registrado.');
                            reload();
                          }}
                        />
                      )}
                    </>
                  ) : (
                    <div className="workspace-actions">
                      <PixelLink
                        icon={canWrite && !product.deletedAt ? 'edit' : 'view'}
                        href={`/productor/productos/${product.id}/editar`}
                      >
                        {canWrite && !product.deletedAt ? 'Editar producto' : 'Consultar producto'}
                      </PixelLink>
                      {canWrite && !product.deletedAt && (
                        <PixelButton
                          icon="remove-product"
                          pixelState={busy === product.id ? 'pending' : 'idle'}
                          className="secondary"
                          disabled={!!busy}
                          onClick={() => void remove(product)}
                        >
                          {busy === product.id ? 'Procesando…' : 'Dar de baja'}
                        </PixelButton>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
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
