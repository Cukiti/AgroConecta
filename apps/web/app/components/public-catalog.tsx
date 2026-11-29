'use client';
import { Breadcrumbs } from './breadcrumbs';
import { PixelButton, PixelLink } from './pixel-controls';

import { useRef, useState, type KeyboardEvent } from 'react';
import {
  z,
  dominicanProvinces,
  inboxSchema,
  provinceForLocation,
  producerSummarySchema,
  producerPublicSchema,
  productSummarySchema,
  favoriteListSchema,
  type ProducerPublic,
} from '@agroconecta/contracts';
import { contactAllowsWhatsApp, dominicanPhone } from '../lib/public-phone';
import { apiRequest, NetworkError, useAuth } from './auth-provider';
import { useFeedback } from './app-feedback';
import { ScreenSkeleton } from './route-loading';
import { LastUpdated, LIVE_REFRESH_MS, LiveRefresh, useRemote } from './workspace-access';
import { usePublicResource } from './use-public-resource';
import { VerifiedProducer } from './verified-producer';
import { FarmAvatar, ProducerCard } from './producer-card';
import { ProductCard } from './product-card';
import { ScreenLead } from './screen-lead';
import { CatalogPhoto } from './catalog-photo';
import { EmptyState } from './ui';
import { pluralize } from './format';
const metaSchema = z.object({
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  totalPages: z.number(),
});
const producersSchema = z.object({ data: z.array(producerSummarySchema), meta: metaSchema });
const producerSchema = z.object({ data: producerPublicSchema });
const productsSchema = z.object({ data: z.array(productSummarySchema), meta: metaSchema });

function Status({ status, updatedAt }: { status: string; updatedAt?: number }) {
  return status === 'error' ? (
    <p className="form-error" role="alert">
      No pudimos actualizar la información. Reintenta antes de comprobar disponibilidad.
      <LastUpdated value={updatedAt} />
    </p>
  ) : status === 'offline' ? (
    <p className="notice" role="status">
      Sin conexión. Comprobaremos la disponibilidad al reconectar.
      <LastUpdated value={updatedAt} />
    </p>
  ) : status === 'paused' ? (
    <p className="notice" role="status">
      Actualización en pausa. Comprobaremos la disponibilidad al volver a esta pestaña.
      <LastUpdated value={updatedAt} />
    </p>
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
export function SavedProducts({ saveFailed = false }: { saveFailed?: boolean }) {
  const { session } = useAuth();
  const notify = useFeedback();
  const { data, error, reload, stale, updatedAt } = useRemote('/customer/favorites', favoriteListSchema, LIVE_REFRESH_MS);
  const [busy, setBusy] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  async function remove(id: string) {
    if (!session || busy) return;
    setBusy(id);
    try {
      await apiRequest(`/customer/favorites/${id}`, {}, session.meta.csrfToken, 'DELETE');
      const card = document.activeElement?.closest('article');
      if (card?.getAttribute('data-product-id') === id || document.activeElement === document.body) heading.current?.focus({ preventScroll: true });
      notify({ message: 'Producto quitado de Guardados.', tone: 'success' });
      reload();
    } catch (error) {
      notify({ message: 'No se pudo quitar el producto.', tone: 'danger',
        retry: error instanceof NetworkError ? () => void remove(id) : undefined });
    } finally {
      setBusy('');
    }
  }
  return (
    <>
      <h1 ref={heading} tabIndex={-1}>Guardados</h1>
      <div className="workspace-actions">
        <PixelLink icon="previous" href="/cuenta">
          Volver a mi cuenta
        </PixelLink>
        {data && <LiveRefresh label="Actualizar guardados" reload={reload} stale={stale} updatedAt={updatedAt} />}
      </div>
      {saveFailed && <p className="form-error" role="alert">No se pudo guardar el producto al iniciar sesión. Puedes intentarlo de nuevo desde el mercado.</p>}
      {error ? (
        <p role="alert">{error} <PixelButton icon="refresh" onClick={reload}>Reintentar</PixelButton></p>
      ) : !data ? (
        <ScreenSkeleton label="Cargando guardados…" kind="catalog" wake />
      ) : data.data.length === 0 ? (
        <EmptyState title="Guarda productos con ♡ para encontrarlos rápido"
          action={<PixelLink icon="catalog" variant="primary" href="/productos">Ir al mercado</PixelLink>} />
      ) : (
        <div className="catalog-grid">
          {data.data.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              businessName={product.producer.businessName}
              heading="h2"
              removing={!!busy}
              onRemove={() => void remove(product.id)}
            />
          ))}
        </div>
      )}
    </>
  );
}

export function PublicProducers() {
  const searchInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [filters, setFilters] = useState({ q: '', province: '' });
  const [page, setPage] = useState(1);
  const query = new URLSearchParams({ page: String(page), pageSize: '20' });
  if (filters.q) query.set('q', filters.q);
  if (filters.province) query.set('province', filters.province);
  const resource = usePublicResource(`/producers?${query}`, producersSchema);
  const filtered = Boolean(filters.q || filters.province);
  const total = resource.data?.meta.total;
  function applyFilters(q: string, province: string) {
    setFilters({ q: q.trim(), province });
    setPage(1);
  }
  return (
    <>
      <ScreenLead title="Conoce a los productores" lead="Encuentra fincas verificadas en República Dominicana." />
      <form className="farm-filters" aria-label="Filtrar fincas" onSubmit={(event) => {
        event.preventDefault();
        applyFilters(name, filters.province);
      }}>
        <label className="field">
          Nombre de la finca
          <input ref={searchInput} type="search" value={name} maxLength={160} onChange={(event) => setName(event.target.value)} />
        </label>
        <label className="field">
          Provincia
          <select value={filters.province} onChange={(event) => applyFilters(name, event.target.value)}>
            <option value="">Todas las provincias</option>
            {dominicanProvinces.map((province) => <option key={province}>{province}</option>)}
          </select>
        </label>
        <div className="farm-filter-actions">
          <PixelButton type="submit" icon="catalog">Buscar</PixelButton>
          {(filtered || name) && <button type="button" className="btn btn-ghost" onClick={() => {
            setName('');
            applyFilters('', '');
            searchInput.current?.focus();
          }}>Limpiar filtros</button>}
        </div>
      </form>
      <div className="farm-directory-status">
        <p role="status">{total == null ? '' : pluralize(total, 'finca')}</p>
        {resource.data && (resource.status === 'ready' || resource.status === 'pending') &&
          <span className="farm-live">Actualización automática</span>}
      </div>
      <Status status={resource.status} updatedAt={resource.updatedAt} />
      {!resource.data && resource.status === 'pending' && <ScreenSkeleton label="Cargando el directorio…" kind="catalog" wake />}
      {resource.status === 'error' && <PixelButton icon="refresh" onClick={resource.reload}>Reintentar</PixelButton>}
      {resource.data && (resource.data.data.length ? (
        <>
          <div className="farm-directory-grid">
            {resource.data.data.map((producer) => (
              <ProducerCard key={producer.id} producer={producer} directory />
            ))}
          </div>
          {resource.data.meta.totalPages > 1 && <Pagination page={page} pages={resource.data.meta.totalPages} setPage={setPage} />}
        </>
      ) : total ? (
        <EmptyState title="Esta página ya no tiene fincas">
          <PixelButton icon="previous" onClick={() => setPage(1)}>Volver a la primera página</PixelButton>
        </EmptyState>
      ) : (
        <EmptyState title={filtered ? 'No encontramos fincas con estos filtros' : 'Aún no hay fincas disponibles'} />
      ))}
    </>
  );
}

const farmTabs = [
  { id: 'products', label: 'Productos' },
  { id: 'about', label: 'Sobre la finca' },
  { id: 'reviews', label: 'Reseñas' },
] as const;
const membershipDate = new Intl.DateTimeFormat('es-DO', {
  month: 'long', year: 'numeric', timeZone: 'America/Santo_Domingo',
});

function FarmContacts({ farm }: { farm: ProducerPublic }) {
  const { session } = useAuth();
  const client = session?.data.role === 'client' ? session.data.id : undefined;
  const { data } = useRemote(client ? '/customer/messages' : null, inboxSchema, LIVE_REFRESH_MS, false, client);
  const thread = data?.data.find((order) => order.counterpartId === farm.id && order.closed === false);
  const phone = dominicanPhone(farm.publicContact ?? '');
  if (!phone && !farm.publicContact && !thread) return null;
  return (
    <div className="farm-contact">
      {phone ? <>
        {contactAllowsWhatsApp(farm.publicContact ?? '') &&
          <a className="btn btn-secondary" href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer">WhatsApp</a>}
        <a className="btn btn-secondary" href={`tel:+${phone}`}>Llamar</a>
      </> : farm.publicContact && <p>{farm.publicContact}</p>}
      {thread && <PixelLink icon="view" variant="primary" href={`/cuenta/mensajes/${thread.orderId}`}>Escribir</PixelLink>}
    </div>
  );
}

export function PublicProducer({ id }: { id: string }) {
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<(typeof farmTabs)[number]['id']>('products');
  const profile = usePublicResource(`/producers/${id}`, producerSchema);
  const catalog = usePublicResource(
    `/producers/${id}/products?page=${page}&pageSize=20`,
    productsSchema,
  );
  const farm = profile.data?.data;
  const farmHref = `/productores/${id}`;
  const rating = farm?.ratingCount && farm.ratingAverage != null
    ? `${farm.ratingAverage.toLocaleString('es-DO')} de 5 · ${pluralize(farm.ratingCount, 'valoración', 'valoraciones')}`
    : '';

  function selectTabWithKeyboard(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = farmTabs.length - 1;
    const targets: Record<string, number> = {
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowRight: index === last ? 0 : index + 1,
      Home: 0,
      End: last,
    };
    const target = targets[event.key];
    if (typeof target !== 'number') return;
    event.preventDefault();
    setTab(farmTabs[target].id);
    document.getElementById(`farm-tab-${farmTabs[target].id}`)?.focus();
  }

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
      <Breadcrumbs items={[{ href: '/productores', label: 'Productores' }]} current={farm?.businessName} />
      <Status status={profile.status} updatedAt={profile.updatedAt} />
      {!farm && profile.status === 'pending' && <ScreenSkeleton label="Cargando el perfil de la finca…" kind="detail" wake />}
      {profile.status === 'error' && <PixelButton icon="refresh" onClick={profile.reload}>Reintentar perfil</PixelButton>}
      {farm && (
        <>
          <header className="farm-profile">
            <div className="farm-profile-cover" aria-hidden="true">
              <CatalogPhoto path={farm.photo?.url} initialVariant="full" fallback={<span className="farm-valley" />} />
              <FarmAvatar producer={farm} />
            </div>
            <div className="farm-profile-body">
              <div>
                <h1>{farm.businessName} <VerifiedProducer size={32} /></h1>
                <ul className="farm-metadata">
                  <li className="farm-location">{provinceForLocation(farm.location) ?? farm.location}</li>
                  {farm.memberSince && <li>Miembro desde <time dateTime={farm.memberSince}>{membershipDate.format(new Date(farm.memberSince))}</time></li>}
                  {rating && <li className="farm-rating"><span aria-hidden="true">★ </span>{rating}</li>}
                </ul>
              </div>
              <FarmContacts farm={farm} />
            </div>
          </header>
          <div className="farm-tabs" role="tablist" aria-label="Perfil de la finca">
            {farmTabs.map(({ id, label }, index) => (
              <button key={id} id={`farm-tab-${id}`} type="button" role="tab"
                aria-selected={tab === id} aria-controls={`farm-panel-${id}`} tabIndex={tab === id ? 0 : -1}
                onClick={() => setTab(id)} onKeyDown={(event) => selectTabWithKeyboard(event, index)}>
                {label}
              </button>
            ))}
          </div>
          <section className="farm-panel" id="farm-panel-products" role="tabpanel" tabIndex={0}
            aria-labelledby="farm-tab-products" hidden={tab !== 'products'}>
            <h2>Catálogo del productor</h2>
            <Status status={catalog.status} updatedAt={catalog.updatedAt} />
            {!catalog.data && catalog.status === 'pending' && <ScreenSkeleton label="Cargando el catálogo de la finca…" kind="catalog" />}
            {catalog.status === 'error' && <PixelButton icon="refresh" onClick={catalog.reload}>Reintentar catálogo</PixelButton>}
            {catalog.data && (catalog.data.data.length ? <div className="catalog-results-grid">
              {catalog.data.data.map((product) => <ProductCard key={product.id} product={product} returnTo={farmHref} />)}
            </div> : <EmptyState title={catalog.data.meta.total ? 'Esta página ya no tiene productos' : 'Aún no hay productos disponibles'} />)}
            {catalog.data && (page > 1 || catalog.data.meta.totalPages > 1) &&
              <Pagination page={page} pages={Math.max(1, catalog.data.meta.totalPages)} setPage={setPage} />}
          </section>
          <section className="farm-panel" id="farm-panel-about" role="tabpanel" tabIndex={0}
            aria-labelledby="farm-tab-about" hidden={tab !== 'about'}>
            {farm.description.trim() ? <>
              <h2>Sobre la finca</h2>
              <p className="public-description">{farm.description}</p>
            </> : <EmptyState title="Aún no hay una presentación de la finca" />}
            {farm.location !== provinceForLocation(farm.location) && <p className="farm-location">{farm.location}</p>}
            {farm.publicContact && dominicanPhone(farm.publicContact) && <p className="public-description">{farm.publicContact}</p>}
          </section>
          <section className="farm-panel" id="farm-panel-reviews" role="tabpanel" tabIndex={0}
            aria-labelledby="farm-tab-reviews" hidden={tab !== 'reviews'}>
            {rating ? <>
              <h2>Valoraciones de la finca</h2>
              <p className="farm-rating"><span aria-hidden="true">★ </span>{rating}</p>
            </> : <EmptyState title="Aún no hay valoraciones de esta finca" />}
          </section>
        </>
      )}
    </>
  );
}
