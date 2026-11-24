'use client';
import { PixelButton, PixelLink } from './pixel-controls';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  z,
  producerSummarySchema,
  producerPublicSchema,
  productSummarySchema,
  productPublicSchema,
  favoriteListSchema,
  checkQuantitySelection,
  presentationCount,
  presentationPlural,
  stepQuantity,
  type ProductSummary,
} from '@agroconecta/contracts';
import { apiBase, apiRequest, ApiError, useAuth } from './auth-provider';
import { touchCart } from './cart-cue';
import { useRemote } from './workspace-access';
import { useShopping } from './shopping-access';
import { usePublicResource } from './use-public-resource';
import { ProducerCard } from './producer-card';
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
const productSchema = z.object({ data: productPublicSchema });
const searchSchema = z.object({ data: z.array(productPublicSchema), meta: metaSchema });
const categoriesSchema = z.object({
  data: z.array(z.object({ code: z.string(), label: z.string() })),
});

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
function presentationText(product: ProductSummary) {
  const name = product.presentation
    ? { unidad: 'Unidad', docena: 'Docena', caja: 'Caja', saco: 'Saco' }[product.presentation]
    : product.unit.label;
  return product.piecesPerPresentation
    ? `Presentación: ${name} · ${product.piecesPerPresentation} piezas`
    : `Presentación: ${name}`;
}
function canOrder(product: ProductSummary) {
  return (
    product.availability !== 'sold_out' &&
    !(
      product.minimumQuantity &&
      /^[0-9]+$/.test(product.stock) &&
      BigInt(product.stock) < BigInt(product.minimumQuantity)
    )
  );
}
function orderText(product: ProductSummary) {
  if (product.availability === 'sold_out') return 'Agotado. No se puede pedir';
  if (!canOrder(product)) return 'No alcanza el mínimo. No se puede pedir';
  return `Se puede pedir. Disponible: ${product.stock} ${product.unit.label}`;
}
function ProductCard({
  product,
  businessName,
  onRemove,
  removing,
}: {
  product: ProductSummary;
  businessName?: string;
  onRemove?: () => void;
  removing?: boolean;
}) {
  return (
    <article className="public-card" data-product-id={product.id} data-stock={product.stock}>
      <Link href={`/productos/${product.id}`} className="pixel-control catalog-hit">
        <Image
          src={`${apiBase}${product.coverImage.url}?variant=thumbnail`}
          alt=""
          width={280}
          height={200}
          unoptimized
          className="catalog-photo"
        />
        <h3 className="catalog-title">{product.name}</h3>
        <p className="catalog-blurb">{product.description}</p>
        {businessName ? <p>{businessName}</p> : null}
        <p>
          <strong>DOP {product.price}</strong>
        </p>
        <p>{presentationText(product)}</p>
        <p>
          <span className="badge">
            {product.availability === 'sold_out'
              ? 'Agotado'
              : canOrder(product)
                ? 'Disponible'
                : 'Mínimo'}
          </span>
        </p>
      </Link>
      {onRemove ? (
        <PixelButton
          icon="remove-product"
          type="button"
          className="secondary"
          disabled={removing}
          aria-label={`Quitar ${product.name}`}
          onClick={onRemove}
        >
          Quitar
        </PixelButton>
      ) : null}
    </article>
  );
}

export function ProductSearch() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ q: '', categoryId: '', availability: '' });
  const query = new URLSearchParams({ page: String(page), pageSize: '12' });
  for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value);
  const result = useRemote(`/products?${query}`, searchSchema);
  const categories = useRemote('/categories', categoriesSchema);
  const formRef = useRef<HTMLFormElement>(null);
  const filtering = Boolean(filters.q || filters.categoryId || filters.availability);

  function apply(form: HTMLFormElement) {
    const data = new FormData(form);
    const next = {
      q: String(data.get('q') ?? '').trim(),
      categoryId: String(data.get('categoryId') ?? ''),
      availability: String(data.get('availability') ?? ''),
    };
    const same =
      page === 1 &&
      next.q === filters.q &&
      next.categoryId === filters.categoryId &&
      next.availability === filters.availability;
    setPage(1);
    setFilters(next);
    if (same) result.reload();
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    apply(event.currentTarget);
  }

  function clearFilters() {
    formRef.current?.reset();
    setPage(1);
    setFilters({ q: '', categoryId: '', availability: '' });
  }

  return (
    <>
      <ScreenLead
        title="Explorar productos"
        lead="Elige una tarjeta para pedir."
      />
      <form className="account-card catalog-filters" ref={formRef} onSubmit={search}>
        <div className="field">
          <label htmlFor="catalog-search">Producto o productor</label>
          <input id="catalog-search" name="q" type="search" maxLength={120} />
        </div>
        <div className="field">
          <label htmlFor="catalog-category">Categoría</label>
          <select id="catalog-category" name="categoryId" onChange={() => formRef.current && apply(formRef.current)}>
            <option value="">Todas</option>
            {categories.data?.data.map((category) => (
              <option key={category.code} value={category.code}>
                {category.label}
              </option>
            ))}
          </select>
        </div>
        {categories.error && (
          <p className="catalog-filter-note" role="alert">
            No se pudieron cargar las categorías.{' '}
            <PixelButton icon="refresh" type="button" onClick={categories.reload}>
              Reintentar
            </PixelButton>
          </p>
        )}
        <div className="field">
          <label htmlFor="catalog-availability">Disponibilidad</label>
          <select
            id="catalog-availability"
            name="availability"
            onChange={() => formRef.current && apply(formRef.current)}
          >
            <option value="">Todas</option>
            <option value="available">Disponible</option>
            <option value="sold_out">Agotado</option>
          </select>
        </div>
        <div className="workspace-actions">
          <PixelButton icon="catalog" className="button">
            Buscar
          </PixelButton>
          {filtering ? (
            <PixelButton
              icon="refresh"
              type="button"
              className="secondary"
              onClick={clearFilters}
            >
              Limpiar
            </PixelButton>
          ) : null}
        </div>
      </form>
      {result.error ? (
        <p role="alert">
          {result.error}{' '}
          <PixelButton icon="refresh" onClick={result.reload}>
            Reintentar
          </PixelButton>
        </p>
      ) : !result.data ? (
        <p role="status">Buscando productos…</p>
      ) : !result.data.data.length ? (
        filters.q || filters.categoryId || filters.availability ? (
          <p role="status">No hay productos para estos filtros.</p>
        ) : (
          <div className="notice">
            <p role="status">Todavía no hay productos.</p>
            <p>
              Un productor los publica desde su panel. Si su cuenta está pendiente, se ven en
              privado hasta que un administrador la apruebe.
            </p>
            <PixelLink icon="register" className="button" href="/registro">
              Crear cuenta de productor
            </PixelLink>
            <PixelLink icon="producers" href="/productores">
              Ver productores
            </PixelLink>
          </div>
        )
      ) : (
        <>
          <p role="status">{result.data.meta.total} productos</p>
          <div className="catalog-grid">
            {result.data.data.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                businessName={product.producer.businessName}
              />
            ))}
          </div>
          <Pagination page={page} pages={result.data.meta.totalPages} setPage={setPage} />
        </>
      )}
    </>
  );
}

function FavoriteButton({ productId }: { productId: string }) {
  const { session } = useAuth();
  const { data, error, reload } = useRemote('/customer/favorites', favoriteListSchema);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const saved = data?.data.some((product) => product.id === productId) ?? false;
  async function toggle() {
    if (!session || busy) return;
    setBusy(true);
    setFailure('');
    try {
      await apiRequest(
        `/customer/favorites/${productId}`,
        {},
        session.meta.csrfToken,
        saved ? 'DELETE' : 'PUT',
      );
      reload();
    } catch {
      setFailure('No se pudo guardar.');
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
      {failure ? <p role="alert">{failure}</p> : null}
      {error ? (
        <PixelButton icon="refresh" type="button" className="secondary" onClick={reload}>
          Reintentar
        </PixelButton>
      ) : null}
    </>
  );
}

function AddToCart({ productId, quantity }: { productId: string; quantity?: string }) {
  const { session, loading } = useAuth();
  const shopping = useShopping().data?.data.enabled;
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  if (!shopping || loading) return null;
  if (!session)
    return (
      <PixelLink icon="login" className="button" href="/iniciar-sesion">
        Inicia sesión para usar el carrito
      </PixelLink>
    );
  if (session.data.role !== 'client') return null;
  const csrf = session.meta.csrfToken;

  async function save() {
    if (!quantity || busy) return;
    setBusy(true);
    setNotice('');
    setError('');
    try {
      await apiRequest(`/customer/cart/items/${productId}`, { quantity }, csrf, 'PUT');
      touchCart();
      setNotice('Cantidad guardada en tu carrito.');
    } catch (failure) {
      setError(
        failure instanceof ApiError && [400, 404].includes(failure.status)
          ? 'No se pudo agregar. Comprueba la disponibilidad, la cantidad o el límite de 50 productos en el carrito.'
          : 'No pudimos guardar la cantidad. Comprueba tu sesión y vuelve a intentarlo.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="workspace-actions">
      <PixelButton
        icon="add-product"
        className="screen-save"
        disabled={!quantity || busy}
        onClick={() => void save()}
      >
        {busy ? 'Guardando…' : 'Agregar al carrito'}
      </PixelButton>
      <PixelLink icon="catalog" className="button" href="/carrito">
        Ver carrito
      </PixelLink>
      <FavoriteButton productId={productId} />
      {notice && <p role="status">{notice}</p>}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </div>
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
          <p>{profile.data.data.location}</p>
          {profile.data.data.publicContact ? <p>{profile.data.data.publicContact}</p> : null}
          {profile.data.data.ratingCount ? (
            <p>Valoración {profile.data.data.ratingAverage}/5</p>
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
export function PublicProduct({ id }: { id: string }) {
  const resource = usePublicResource(`/products/${id}`, productSchema);
  const [quantity, setQuantity] = useState('');
  const seeded = useRef('');
  const loaded = resource.data?.data;
  useEffect(() => {
    if (!loaded || seeded.current === loaded.id) return;
    seeded.current = loaded.id;
    const start =
      loaded.minimumQuantity && loaded.minimumQuantity !== '0' ? loaded.minimumQuantity : '1';
    const picked = checkQuantitySelection(
      start,
      loaded.stock,
      loaded.unit.quantityScale,
      loaded.minimumQuantity,
    );
    setQuantity(picked.valid ? picked.quantity : '');
  }, [loaded]);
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
  const blocked =
    !!product &&
    (product.availability === 'sold_out' ||
      (!!product.minimumQuantity &&
        /^[0-9]+$/.test(product.stock) &&
        BigInt(product.stock) < BigInt(product.minimumQuantity)));
  const selection = product
    ? checkQuantitySelection(
        quantity,
        product.stock,
        product.unit.quantityScale,
        product.minimumQuantity,
      )
    : undefined;
  const current = resource.status === 'ready';
  const counted = product?.presentation ? presentationPlural(product.presentation) : undefined;
  const less =
    product &&
    stepQuantity(
      quantity,
      -1,
      product.stock,
      product.unit.quantityScale,
      product.minimumQuantity,
    );
  const more =
    product &&
    stepQuantity(quantity, 1, product.stock, product.unit.quantityScale, product.minimumQuantity);
  const message = !current
    ? ''
    : blocked
      ? product?.availability === 'sold_out'
        ? 'Este producto está agotado.'
        : 'No alcanza el mínimo para pedirlo.'
      : selection?.valid
        ? ''
        : selection?.reason === 'sold_out'
          ? 'Este producto está agotado.'
          : selection?.reason === 'below_minimum' && product?.presentation
            ? `El mínimo es ${presentationCount(product.minimumQuantity ?? '1', product.presentation)}.`
            : selection?.reason === 'below_minimum'
              ? `El mínimo es ${product!.minimumQuantity} ${product!.unit.label}.`
              : selection?.reason === 'exceeds_stock'
                ? `La cantidad supera el inventario. Quedan ${product!.stock} ${counted ?? product!.unit.label}.`
                : product?.presentation
                  ? 'Pide una cantidad entera.'
                  : 'Hasta tres decimales.';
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
      <Status status={resource.status} />
      {!product && (
        <PixelButton
          icon="refresh"
          className="secondary"
          disabled={resource.status === 'pending'}
          onClick={resource.reload}
        >
          Actualizar disponibilidad
        </PixelButton>
      )}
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
          <p>{presentationText(product)}</p>
          <div className="stock-row">
            <p data-testid="product-stock" data-stock={product.stock}>
              {orderText(product)}
            </p>
            <PixelButton
              icon="refresh"
              className="secondary"
              disabled={resource.status === 'pending'}
              onClick={resource.reload}
            >
              Actualizar disponibilidad
            </PixelButton>
          </div>
          <div className="field">
            <label htmlFor="quantity">
              Cantidad en {counted ?? product.unit.label}
            </label>
            <div className="quantity-step">
              <PixelButton
                icon="previous"
                type="button"
                className="secondary"
                aria-label="Restar"
                disabled={!current || blocked || !less || less === quantity}
                onClick={() =>
                  setQuantity((value) =>
                    stepQuantity(
                      value,
                      -1,
                      product.stock,
                      product.unit.quantityScale,
                      product.minimumQuantity,
                    ),
                  )
                }
              >
                −
              </PixelButton>
              <input
                id="quantity"
                type="text"
                inputMode={product.unit.quantityScale === 0 ? 'numeric' : 'decimal'}
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                maxLength={15}
                disabled={!current || blocked}
                aria-invalid={current && !!quantity && !selection?.valid}
                aria-describedby={message ? 'quantity-help quantity-status' : 'quantity-help'}
              />
              <PixelButton
                icon="next"
                type="button"
                className="secondary"
                aria-label="Sumar"
                disabled={!current || blocked || !more || more === quantity}
                onClick={() =>
                  setQuantity((value) =>
                    stepQuantity(
                      value,
                      1,
                      product.stock,
                      product.unit.quantityScale,
                      product.minimumQuantity,
                    ),
                  )
                }
              >
                +
              </PixelButton>
            </div>
            <small id="quantity-help">
              {product.presentation
                ? `De ${product.minimumQuantity} a ${product.stock} ${counted}.`
                : product.unit.quantityScale === 0
                  ? 'Cantidades enteras.'
                  : 'Hasta tres decimales.'}
            </small>
            {message ? (
              <p id="quantity-status" role="status">
                {message}
              </p>
            ) : null}
          </div>
          <AddToCart
            key={product.id}
            productId={product.id}
            quantity={current && !blocked && selection?.valid ? selection.quantity : undefined}
          />
        </section>
      )}
    </>
  );
}
