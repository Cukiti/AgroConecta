'use client';
import { PixelButton, PixelLink } from './pixel-controls';
import { PixelIcon } from './pixel-icon';

import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import {
  z,
  producerSummarySchema,
  producerPublicSchema,
  productSummarySchema,
  productPublicSchema,
  checkQuantitySelection,
  type ProductSummary,
} from '@agroconecta/contracts';
import { apiBase } from './auth-provider';
import { usePublicResource } from './use-public-resource';
const metaSchema = z.object({
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  totalPages: z.number(),
});
const producersSchema = z.object({ data: z.array(producerSummarySchema), meta: metaSchema });
const producerSchema = z.object({ data: producerPublicSchema });
const productsSchema = z.object({ data: z.array(productSummarySchema), meta: metaSchema });
const productSchema = z.object({ data: productPublicSchema });

function Status({ status }: { status: string }) {
  return status === 'error' ? (
    <p className="form-error" role="alert">
      No pudimos actualizar la información. Los datos anteriores pueden estar desactualizados.
      Reintenta antes de comprobar disponibilidad.
    </p>
  ) : status === 'offline' ? (
    <p className="notice" role="status">
      Sin conexión. Los datos pueden estar desactualizados; comprobaremos la disponibilidad al
      reconectar.
    </p>
  ) : status === 'paused' ? (
    <p className="notice" role="status">
      Actualización en pausa. Comprobaremos la disponibilidad al volver a esta pestaña.
    </p>
  ) : status === 'pending' ? (
    <p role="status">Consultando información…</p>
  ) : null;
}
function Pagination({
  page,
  pages,
  setPage,
}: {
  page: number;
  pages: number;
  setPage: (value: number) => void;
}) {
  return (
    <nav className="workspace-actions" aria-label="Paginación">
      <PixelButton
        icon="previous"
        className="secondary"
        disabled={page <= 1}
        onClick={() => setPage(page - 1)}
      >
        Anterior
      </PixelButton>
      <span>
        Página {page} · {pages} páginas
      </span>
      <PixelButton
        icon="next"
        className="secondary"
        disabled={page >= pages}
        onClick={() => setPage(page + 1)}
      >
        Siguiente
      </PixelButton>
    </nav>
  );
}
function ProductCard({ product }: { product: ProductSummary }) {
  return (
    <article className="public-card" data-product-id={product.id} data-stock={product.stock}>
      <Link href={`/productos/${product.id}`} className="pixel-control">
        <Image
          src={`${apiBase}${product.coverImage.url}?variant=thumbnail`}
          alt={product.name}
          width={280}
          height={200}
          unoptimized
          className="catalog-photo"
        />
        <h3 className="catalog-title">
          <PixelIcon name="view" />
          {product.name}
        </h3>
      </Link>
      <p>{product.description}</p>
      <p>
        <strong>
          DOP {product.price} / {product.unit.label}
        </strong>
      </p>
      <p>
        {product.availability === 'sold_out'
          ? 'Agotado'
          : `Disponible: ${product.stock} ${product.unit.label}`}
      </p>
    </article>
  );
}

export function PublicProducers() {
  const [page, setPage] = useState(1);
  const resource = usePublicResource(`/producers?page=${page}&pageSize=20`, producersSchema);
  return (
    <>
      <div className="account-heading">
        <div>
          <p className="eyebrow">DEL CAMPO A TU MESA</p>
          <h1>Conoce a los productores</h1>
          <p>Explora negocios agrícolas aprobados y sus productos.</p>
        </div>
        <PixelLink icon="brand-tree" href="/">
          Inicio
        </PixelLink>
      </div>
      <Status status={resource.status} />
      <PixelButton
        icon="producers"
        className="secondary"
        disabled={resource.status === 'pending'}
        onClick={resource.reload}
      >
        Actualizar productores
      </PixelButton>
      {resource.data && (
        <>
          <p>{resource.data.meta.total} productores disponibles.</p>
          {!resource.data.data.length && (
            <p className="notice">No hay productores disponibles en esta página.</p>
          )}
          <div className="catalog-grid">
            {resource.data.data.map((producer) => (
              <article className="public-card" key={producer.id}>
                <Link href={`/productores/${producer.id}`}>
                  {producer.photo ? (
                    <Image
                      src={`${apiBase}${producer.photo.url}?variant=thumbnail`}
                      width={280}
                      height={200}
                      unoptimized
                      alt={`Foto de ${producer.businessName}`}
                      className="catalog-photo"
                    />
                  ) : (
                    <p className="photo-placeholder">Sin foto de perfil</p>
                  )}
                  <h2>{producer.businessName}</h2>
                </Link>
                <p>{producer.location}</p>
                <PixelLink icon="catalog" href={`/productores/${producer.id}`}>
                  Ver perfil y catálogo
                </PixelLink>
              </article>
            ))}
          </div>
          <Pagination page={page} pages={resource.data.meta.totalPages} setPage={setPage} />
        </>
      )}
    </>
  );
}
export function PublicProducer({ id }: { id: string }) {
  const [page, setPage] = useState(1);
  const profile = usePublicResource(`/producers/${id}`, producerSchema);
  const catalog = usePublicResource(
    `/producers/${id}/products?page=${page}&pageSize=20`,
    productsSchema,
  );
  if (profile.status === 'not_found' || catalog.status === 'not_found')
    return (
      <section className="account-card">
        <h1>Productor no disponible</h1>
        <p>El perfil no existe o ya no está disponible públicamente.</p>
        <PixelLink icon="previous" href="/productores">
          Volver a productores
        </PixelLink>
        <PixelButton
          icon="refresh"
          className="secondary"
          onClick={() => {
            profile.reload();
            catalog.reload();
          }}
        >
          Reintentar
        </PixelButton>
      </section>
    );
  return (
    <>
      <nav className="workspace-actions" aria-label="Ruta de navegación">
        <PixelLink icon="brand-tree" href="/">
          Inicio
        </PixelLink>
        <PixelLink icon="producers" href="/productores">
          Productores
        </PixelLink>
      </nav>
      <Status status={profile.status} />
      {profile.data && (
        <section className="account-card">
          <h1>{profile.data.data.businessName}</h1>
          {profile.data.data.photo && (
            <Image
              src={`${apiBase}${profile.data.data.photo.url}`}
              width={240}
              height={180}
              unoptimized
              alt={`Foto de ${profile.data.data.businessName}`}
              className="profile-photo"
            />
          )}
          <p className="public-description">
            {profile.data.data.description || 'Este productor aún no añadió una descripción.'}
          </p>
          <p>Ubicación: {profile.data.data.location}</p>
          <p>Contacto público: {profile.data.data.publicContact || 'No indicado'}</p>
        </section>
      )}
      <div className="account-heading">
        <h2>Catálogo del productor</h2>
        <PixelButton
          icon="catalog"
          className="secondary"
          disabled={profile.status === 'pending' || catalog.status === 'pending'}
          onClick={() => {
            profile.reload();
            catalog.reload();
          }}
        >
          Actualizar perfil y catálogo
        </PixelButton>
      </div>
      <Status status={catalog.status} />
      {catalog.data && (
        <>
          {!catalog.data.data.length && (
            <p className="notice">Este productor no tiene productos disponibles en esta página.</p>
          )}
          <div className="catalog-grid">
            {catalog.data.data.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <Pagination page={page} pages={catalog.data.meta.totalPages} setPage={setPage} />
        </>
      )}
    </>
  );
}
export function PublicProduct({ id }: { id: string }) {
  const resource = usePublicResource(`/products/${id}`, productSchema);
  const [quantity, setQuantity] = useState('');
  if (resource.status === 'not_found')
    return (
      <section className="account-card">
        <h1>Producto no disponible</h1>
        <p>El producto no existe o ya no está disponible públicamente.</p>
        <PixelLink icon="producers" href="/productores">
          Ver productores
        </PixelLink>
        <PixelButton icon="refresh" className="secondary" onClick={resource.reload}>
          Reintentar
        </PixelButton>
      </section>
    );
  const product = resource.data?.data;
  const selection = product
    ? checkQuantitySelection(quantity, product.stock, product.unit.quantityScale)
    : undefined;
  const current = resource.status === 'ready';
  const message = selection?.valid
    ? `Cantidad válida: ${selection.quantity} ${product!.unit.label}.`
    : selection?.reason === 'sold_out'
      ? 'Este producto está agotado.'
      : selection?.reason === 'exceeds_stock'
        ? 'La cantidad supera el inventario mostrado. Corrígela; tu selección se conserva.'
        : 'Introduce una cantidad positiva, sin separadores de miles, usando punto decimal cuando corresponda.';
  return (
    <>
      <nav className="workspace-actions" aria-label="Ruta de navegación">
        <PixelLink icon="brand-tree" href="/">
          Inicio
        </PixelLink>
        <PixelLink icon="producers" href="/productores">
          Productores
        </PixelLink>
        {product && (
          <PixelLink icon="producers" href={`/productores/${product.producer.id}`}>
            {product.producer.businessName}
          </PixelLink>
        )}
      </nav>
      <Status status={resource.status} />
      <PixelButton
        icon="refresh"
        className="secondary"
        disabled={resource.status === 'pending'}
        onClick={resource.reload}
      >
        Actualizar disponibilidad
      </PixelButton>
      {product && (
        <section className="account-card">
          <h1>{product.name}</h1>
          <p>
            <PixelLink icon="producers" href={`/productores/${product.producer.id}`}>
              {product.producer.businessName}
            </PixelLink>{' '}
            · {product.category.label}
          </p>
          <div className="product-images">
            {product.images.map((image, index) => (
              <Image
                key={image.id}
                src={`${apiBase}${image.url}`}
                width={320}
                height={240}
                unoptimized
                alt={`${product.name}, imagen ${index + 1}`}
                className="catalog-photo"
              />
            ))}
          </div>
          <p className="public-description">{product.description}</p>
          <p>
            <strong>
              DOP {product.price} / {product.unit.label}
            </strong>
          </p>
          <p data-testid="product-stock" data-stock={product.stock}>
            {product.availability === 'sold_out'
              ? 'Agotado'
              : `Disponible: ${product.stock} ${product.unit.label}`}
          </p>
          <div className="field">
            <label htmlFor="quantity">Cantidad en {product.unit.label}</label>
            <input
              id="quantity"
              type="text"
              inputMode={product.unit.quantityScale === 0 ? 'numeric' : 'decimal'}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              maxLength={15}
              disabled={!current || product.availability === 'sold_out'}
              aria-invalid={current && !!quantity && !selection?.valid}
              aria-describedby="quantity-help quantity-status"
            />
            <small id="quantity-help">
              {product.unit.quantityScale === 0
                ? 'Esta unidad admite cantidades enteras.'
                : 'Esta unidad por peso admite hasta tres decimales.'}{' '}
              La selección es local; no reserva inventario.
            </small>
            <p id="quantity-status" role="status">
              {current ? message : 'Comprueba la disponibilidad antes de validar la cantidad.'}
            </p>
          </div>
        </section>
      )}
    </>
  );
}
