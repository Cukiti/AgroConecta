'use client';
import { Breadcrumbs } from './breadcrumbs';
import { PixelButton, PixelLink } from './pixel-controls';

import Image from 'next/image';
import { useState } from 'react';
import {
  z,
  producerSummarySchema,
  producerPublicSchema,
  productSummarySchema,
  favoriteListSchema,
} from '@agroconecta/contracts';
import { apiBase, apiRequest, useAuth } from './auth-provider';
import { useRemote } from './workspace-access';
import { usePublicResource } from './use-public-resource';
import { VerifiedProducer } from './verified-producer';
import { ProducerCard } from './producer-card';
import { ProductCard } from './product-card';
import { ScreenLead } from './screen-lead';
const metaSchema = z.object({
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  totalPages: z.number(),
});
const producersSchema = z.object({ data: z.array(producerSummarySchema), meta: metaSchema });
const producerSchema = z.object({ data: producerPublicSchema });
const productsSchema = z.object({ data: z.array(productSummarySchema), meta: metaSchema });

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
export function SavedProducts() {
  const { session } = useAuth();
  const { data, error, reload } = useRemote('/customer/favorites', favoriteListSchema);
  const [busy, setBusy] = useState('');
  const [failure, setFailure] = useState('');
  async function remove(id: string) {
    if (!session || busy) return;
    setBusy(id);
    setFailure('');
    try {
      await apiRequest(`/customer/favorites/${id}`, {}, session.meta.csrfToken, 'DELETE');
      reload();
    } catch {
      setFailure('No se pudo quitar.');
    } finally {
      setBusy('');
    }
  }
  return (
    <>
      <ScreenLead title="Guardados" />
      <div className="workspace-actions">
        <PixelLink icon="previous" href="/cuenta">
          Volver a mi cuenta
        </PixelLink>
        <PixelLink icon="catalog" href="/productos">
          Mercado
        </PixelLink>
      </div>
      {failure ? <p role="alert">{failure}</p> : null}
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <p role="status">Cargando guardados…</p>
      ) : data.data.length === 0 ? (
        <p role="status">Nada guardado.</p>
      ) : (
        <div className="catalog-grid">
          {data.data.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              businessName={product.producer.businessName}
              removing={busy === product.id}
              onRemove={() => void remove(product.id)}
            />
          ))}
        </div>
      )}
      <PixelButton icon="refresh" className="secondary" onClick={reload}>
        Actualizar
      </PixelButton>
    </>
  );
}

export function PublicProducers() {
  const [page, setPage] = useState(1);
  const resource = usePublicResource(`/producers?page=${page}&pageSize=20`, producersSchema);
  return (
    <>
      <ScreenLead
        title="Conoce a los productores"
        lead="Fincas aprobadas."
      >
        <PixelLink icon="brand-tree" className="secondary" href="/">
          Inicio
        </PixelLink>
      </ScreenLead>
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
            <p className="notice">No hay fincas aprobadas en esta página.</p>
          )}
          <div className="catalog-grid">
            {resource.data.data.map((producer) => (
              <ProducerCard key={producer.id} producer={producer} />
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
      <Breadcrumbs items={[{ href: '/productores', label: 'Productores' }]} current={profile.data?.data.businessName} />
      <Status status={profile.status} />
      {profile.data && (
        <section className="account-card">
          <h1>{profile.data.data.businessName}&nbsp;<VerifiedProducer size={32} /></h1>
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
          <p>{profile.data.data.location}</p>
          {profile.data.data.publicContact ? <p>{profile.data.data.publicContact}</p> : null}
          {profile.data.data.ratingCount ? (
            <p>★ {profile.data.data.ratingAverage}/5</p>
          ) : null}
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
            <p className="notice">
              Este productor no tiene productos disponibles en esta página. La mercancía pendiente
              de aprobación no sale al mercado.
            </p>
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
