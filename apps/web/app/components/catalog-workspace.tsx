'use client';

import { useEffect, useId, useMemo, useState, useSyncExternalStore, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  dominicanProvinces, productPublicSchema, productSearchQuerySchema, z,
} from '@agroconecta/contracts';
import { catalogApiPath, catalogHref, emptyProductFilters, readProductFilters, type ProductFilters } from '../lib/catalog-query';
import { formatMoney, pluralize } from './format';
import { CatalogActions } from './catalog-actions';
import { PixelButton, PixelLink } from './pixel-controls';
import { ProductCard } from './product-card';
import { EmptyState, Modal, Skeleton } from './ui';
import { WakeNotice } from './app-feedback';
import { useRemote } from './workspace-access';

const searchSchema = z.discriminatedUnion('enabled', [
  z.object({ enabled: z.literal(false) }),
  z.object({
    enabled: z.literal(true),
    data: z.array(productPublicSchema),
    meta: z.object({ page: z.number(), total: z.number(), totalPages: z.number() }),
  }),
]);
const categoriesSchema = z.object({
  data: z.array(z.object({ code: z.string(), label: z.string() })),
});
const filterKeys = ['q', 'location', 'categoryId', 'minPrice', 'maxPrice', 'availability'] as const;
type FilterKey = (typeof filterKeys)[number];
const availabilityOptions = {
  available: 'Disponible',
  sold_out: 'Agotado',
  below_minimum: 'Cantidad insuficiente para el pedido mínimo',
} as const;
const sortOptions = {
  recent: 'Más recientes',
  price_asc: 'Precio de menor a mayor',
  price_desc: 'Precio de mayor a menor',
} as const;
const desktopMedia = '(min-width: 921px)';
const desktopSnapshot = () => window.matchMedia(desktopMedia).matches;
function watchDesktop(change: () => void) {
  const media = window.matchMedia(desktopMedia);
  media.addEventListener('change', change);
  return () => media.removeEventListener('change', change);
}
const assumeDesktop = () => true;

function CatalogFilters({
  draft, categories, error, onChange, onSubmit, onClear,
}: {
  draft: ProductFilters;
  categories: { code: string; label: string }[];
  error: string;
  onChange: (key: FilterKey, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClear: () => void;
}) {
  const id = useId();
  return (
    <form className="catalog-filter-form" aria-label="Filtros del mercado" onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor={id + '-query'}>Producto o productor</label>
        <input id={id + '-query'} type="search" value={draft.q} maxLength={120}
          onChange={(event) => onChange('q', event.target.value)} />
      </div>
      <div className="field">
        <label htmlFor={id + '-location'}>Ubicación del productor</label>
        <input id={id + '-location'} type="search" list={id + '-provinces'} value={draft.location}
          placeholder="Provincia o localidad" maxLength={200} onChange={(event) => onChange('location', event.target.value)} />
        <datalist id={id + '-provinces'}>
          {dominicanProvinces.map((name) => <option key={name} value={name} />)}
        </datalist>
      </div>
      <div className="field">
        <label htmlFor={id + '-category'}>Categoría</label>
        <select id={id + '-category'} value={draft.categoryId} onChange={(event) => onChange('categoryId', event.target.value)}>
          <option value="">Todas</option>
          {categories.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
        </select>
      </div>
      <div className="catalog-price-filters">
        {(['minPrice', 'maxPrice'] as const).map((key, index) => (
          <div className="field" key={key}>
            <label htmlFor={id + key}>Precio {index ? 'máximo' : 'mínimo'} (RD$)</label>
            <input id={id + key} inputMode="decimal" maxLength={13} value={draft[key]}
              aria-invalid={!!error} aria-describedby={error ? id + '-error' : undefined}
              onChange={(event) => onChange(key, event.target.value)} />
          </div>
        ))}
      </div>
      <p id={id + '-error'} className="catalog-price-error" role="status">{error}</p>
      <div className="field">
        <label htmlFor={id + '-availability'}>Disponibilidad</label>
        <select id={id + '-availability'} value={draft.availability} onChange={(event) => onChange('availability', event.target.value)}>
          <option value="">Todas</option>
          {Object.entries(availabilityOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <div className="workspace-actions">
        <PixelButton icon="catalog" size="sm" type="submit" disabled={!!error}>Buscar</PixelButton>
        {filterKeys.some((key) => draft[key]) && (
          <PixelButton icon="refresh" variant="ghost" size="sm" type="button" onClick={onClear}>Limpiar filtros</PixelButton>
        )}
      </div>
    </form>
  );
}

function trimmedFilters(filters: ProductFilters) {
  return Object.fromEntries(Object.entries(filters).map(([key, value]) => [key, value.trim()])) as ProductFilters;
}

function filterError(filters: ProductFilters) {
  const { minPrice: min, maxPrice: max } = filters;
  const price = /^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/;
  if ((min && !price.test(min)) || (max && !price.test(max))) return 'Escribe un precio válido, con hasta dos decimales.';
  if (min && max && Number(min) > Number(max)) return 'El precio máximo debe ser igual o mayor al mínimo.';
  return '';
}

function setCatalogUrl(filters: ProductFilters, push = false) {
  const url = catalogHref(filters);
  if (window.location.pathname + window.location.search === url) return;
  if (push) window.history.pushState(null, '', url);
  else window.history.replaceState(null, '', url);
}

export function CatalogWorkspace({ initialFilters }: { initialFilters: ProductFilters }) {
  const params = useSearchParams();
  const active = useMemo(() => params ? readProductFilters(Object.fromEntries(params)) : initialFilters, [params, initialFilters]);
  const currentHref = catalogHref(active);
  const [previousHref, setPreviousHref] = useState(currentHref);
  const [draft, setDraft] = useState(active);
  const [open, setOpen] = useState(false);
  const desktop = useSyncExternalStore(watchDesktop, desktopSnapshot, assumeDesktop);
  if (previousHref !== currentHref) {
    setPreviousHref(currentHref);
    if (catalogHref(trimmedFilters(draft)) !== currentHref) setDraft(active);
  }
  const trimmed = trimmedFilters(draft);
  const error = filterError(trimmed);
  const draftHref = catalogHref(trimmed);

  useEffect(() => {
    if (error || draftHref === currentHref) return;
    const timer = window.setTimeout(() => {
      if (window.location.pathname + window.location.search !== draftHref)
        window.history.replaceState(null, '', draftHref);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [currentHref, draftHref, error]);

  const result = useRemote(catalogApiPath(active), searchSchema);
  const products = result.data?.enabled ? result.data : undefined;
  const lastPage = products?.meta.totalPages;
  useEffect(() => {
    if (lastPage && Number(active.page) > lastPage) setCatalogUrl({ ...active, page: String(lastPage) });
  }, [active, lastPage]);
  const categories = useRemote(products ? '/categories' : null, categoriesSchema);
  const applied = filterKeys.filter((key) => active[key]);

  function changeFilter(key: FilterKey, value: string) {
    setDraft((previous) => ({ ...previous, [key]: value, page: '1' }));
  }

  function clearFilters() {
    const cleared = { ...emptyProductFilters, sort: active.sort };
    setDraft(cleared);
    setCatalogUrl(cleared);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (error || !productSearchQuerySchema.safeParse(
      Object.fromEntries(Object.entries(trimmed).filter(([, value]) => value)),
    ).success) return;
    if (draftHref === currentHref) result.reload();
    else setCatalogUrl(trimmed);
    setOpen(false);
  }

  function removeFilter(key: FilterKey) {
    const next = { ...active, [key]: '', page: '1' };
    setDraft(next);
    setCatalogUrl(next);
  }

  function filterLabel(key: FilterKey) {
    const value = active[key];
    switch (key) {
      case 'categoryId': return categories.data?.data.find((item) => item.code === value)?.label ?? value;
      case 'availability': return availabilityOptions[value as keyof typeof availabilityOptions];
      case 'minPrice': return `Desde ${formatMoney(value)}`;
      case 'maxPrice': return `Hasta ${formatMoney(value)}`;
      default: return value;
    }
  }

  const fields = (
    <>
      <CatalogFilters draft={draft} categories={categories.data?.data ?? []} error={error} onChange={changeFilter} onClear={clearFilters} onSubmit={submit} />
      {categories.error && <p role="alert">Las categorías no cargaron. <PixelButton icon="refresh" onClick={categories.reload}>Reintentar</PixelButton></p>}
    </>
  );

  if (result.data?.enabled === false) return (
    <>
      <h1>Explorar productos</h1>
      <p role="status">Las compras no están disponibles en este momento.</p>
    </>
  );
  return (
    <>
      <h1>Explorar productos</h1>
      <div className="catalog-layout">
        {desktop && <aside className="catalog-filter-sidebar" aria-label="Filtros"><h2>Filtros</h2>{fields}</aside>}
        <Modal title="Filtros" placement="bottom" open={open && !desktop} onDismiss={() => setOpen(false)}>
          {open && !desktop && fields}
        </Modal>
        <div className="catalog-results">
          <h2 className="visually-hidden">Resultados del mercado</h2>
          <div className="catalog-toolbar">
            <PixelButton icon="view" variant="secondary" type="button" className="catalog-open-filters" onClick={() => setOpen(true)}>
              Filtros{applied.length ? ` (${applied.length})` : ''}
            </PixelButton>
            <p role="status">{products ? pluralize(products.meta.total, 'producto') : result.error ? 'Catálogo sin actualizar' : 'Buscando productos…'}</p>
            <div className="field">
              <label htmlFor="product-sort">Ordenar</label>
              <select id="product-sort" value={active.sort} onChange={(event) => {
                const next = { ...(error ? active : trimmed), sort: event.target.value, page: '1' };
                setDraft(next);
                setCatalogUrl(next);
              }}>
                {Object.entries(sortOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          </div>
          {applied.length > 0 && <div className="catalog-active" aria-label="Filtros activos">
            {applied.map((key) => <PixelButton key={key} icon="remove-image" variant="secondary" size="sm" type="button"
              aria-label={`Quitar filtro ${filterLabel(key)}`} onClick={() => removeFilter(key)}>{filterLabel(key)}</PixelButton>)}
          </div>}
          {result.error ? (
            <EmptyState title="No pudimos cargar los productos" action={<PixelButton icon="refresh" onClick={result.reload}>Reintentar</PixelButton>} />
          ) : !products ? (
            <>
              <WakeNotice />
              <div className="catalog-results-grid" aria-hidden="true">
                {[1, 2, 3, 4].map((item) => <Skeleton key={item} height="15rem" />)}
              </div>
            </>
          ) : products.data.length === 0 ? (
            applied.length
              ? <EmptyState title="No hay productos para estos filtros." action={<PixelButton icon="refresh" onClick={clearFilters}>Limpiar filtros</PixelButton>} />
              : <EmptyState title="Todavía no hay productos." action={<PixelLink href="/registro?rol=productor" icon="register" variant="primary">Crear cuenta de productor</PixelLink>} />
          ) : (
            <CatalogActions>
              <div className="catalog-results-grid">
                {products.data.map((product, index) => <ProductCard key={product.id} product={product} businessName={product.producer.businessName}
                  producerLocation={product.producer.location} returnTo={currentHref} eagerPhoto={index === 0}
                  photoSizes="(max-width: 660px) calc(50vw - 44px), (max-width: 1200px) 27vw, 280px" />)}
              </div>
            </CatalogActions>
          )}
          {products && products.meta.totalPages > 1 && (
            <nav className="workspace-actions" aria-label="Paginación">
              <PixelButton icon="previous" variant="secondary" type="button" disabled={products.meta.page <= 1}
                onClick={() => setCatalogUrl({ ...active, page: String(products.meta.page - 1) }, true)}>Anterior</PixelButton>
              <span>Página {products.meta.page} de {products.meta.totalPages}</span>
              <PixelButton icon="next" variant="secondary" type="button" disabled={products.meta.page >= products.meta.totalPages}
                onClick={() => setCatalogUrl({ ...active, page: String(products.meta.page + 1) }, true)}>Siguiente</PixelButton>
            </nav>
          )}
        </div>
      </div>
    </>
  );
}
