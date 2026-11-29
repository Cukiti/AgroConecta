'use client';

import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { checkQuantitySelection, favoriteListSchema, type ProductSummary } from '@agroconecta/contracts';
import { purchaseLogin } from '../lib/purchase-intent';
import { rememberSavedProduct, savedLogin } from '../lib/saved-intent';
import { apiRequest, NetworkError, useAuth } from './auth-provider';
import { useFeedback } from './app-feedback';
import { touchCart } from './cart-cue';
import { PixelButton } from './pixel-controls';
import { useRemote } from './workspace-access';

function flyToCart(button: HTMLButtonElement) {
  if (document.documentElement.dataset.reducedMotion === 'true' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const link = [...document.querySelectorAll<HTMLElement>('.site-header a[href="/carrito"]')]
    .find((anchor) => anchor.getClientRects().length > 0);
  if (!link || !button.isConnected) return;
  const from = button.getBoundingClientRect();
  const to = link.getBoundingClientRect();
  const image = document.createElement('img');
  image.alt = '';
  image.src = '/pixel/add-product-on-light.png';
  image.className = 'cart-flying-icon';
  image.style.left = `${from.left + from.width / 2 - 16}px`;
  image.style.top = `${from.top + from.height / 2 - 16}px`;
  document.body.append(image);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const animation = image.animate([
    { transform: 'translate(0, 0) scale(1)', opacity: 1 },
    { transform: `translate(${dx}px, ${dy}px) scale(.55)`, opacity: 0 },
  ], { duration: 230, easing: 'ease-out' });
  void animation.finished.then(() => image.remove(), () => image.remove());
}

type CatalogActionState = {
  saved: ReadonlySet<string>;
  pending: ReadonlySet<string>;
  favoritesReady: boolean;
  add: (product: ProductSummary, button: HTMLButtonElement) => void;
  save: (product: ProductSummary) => void;
};
const CatalogActionContext = createContext<CatalogActionState | null>(null);

export function CatalogActions({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  return <CatalogActionsForSession key={session?.data.id ?? 'visitor'} loading={loading}>{children}</CatalogActionsForSession>;
}

function CatalogActionsForSession({ children, loading }: { children: ReactNode; loading: boolean }) {
  const { session } = useAuth();
  const notify = useFeedback();
  const router = useRouter();
  const client = session?.data.role === 'client';
  const favorites = useRemote(client ? '/customer/favorites' : null, favoriteListSchema);
  const [changes, setChanges] = useState<ReadonlyMap<string, boolean>>(new Map());
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const busy = useRef(new Set<string>());
  const saved = new Set(favorites.data?.data.map((product) => product.id));
  for (const [id, value] of changes) {
    if (value) saved.add(id);
    else saved.delete(id);
  }

  async function action(key: string, work: () => Promise<void>, success: string, failure: string, safeToReplay = false) {
    if (busy.current.has(key)) return;
    busy.current.add(key);
    setPending(new Set(busy.current));
    try {
      await work();
      notify({ message: success, tone: 'success' });
    } catch (error) {
      const network = error instanceof NetworkError;
      const retry = network && (safeToReplay || error.unsent)
        ? () => void action(key, work, success, failure, safeToReplay) : undefined;
      notify({
        message: !network ? failure : retry
          ? 'No pudimos conectar. Comprueba tu conexión y reintenta.'
          : 'Se perdió la conexión. Revisa la cantidad en el carrito antes de agregar otra vez.',
        tone: 'danger',
        retry,
      });
    } finally {
      busy.current.delete(key);
      setPending(new Set(busy.current));
    }
  }

  function add(product: ProductSummary, button: HTMLButtonElement) {
    const minimum = product.minimumQuantity ?? (
      product.unit.quantityScale === 3 && Number(product.stock) < 1 ? product.stock : '1'
    );
    const selection = checkQuantitySelection(minimum, product.stock, product.unit.quantityScale, product.minimumQuantity);
    if (!selection.valid) {
      notify({ message: 'El producto ya no tiene cantidad suficiente.', tone: 'danger' });
      return;
    }
    const quantity = selection.quantity;
    if (!session) {
      router.push(purchaseLogin({ action: 'quick-cart', productId: product.id, producerId: product.producerId, quantity }));
      return;
    }
    if (!client) return;
    void action(`cart:${product.id}`, async () => {
      await apiRequest(`/customer/cart/items/${product.id}`, { quantity, increment: true }, session.meta.csrfToken, 'PUT');
      touchCart();
      flyToCart(button);
    }, 'Producto agregado al carrito.', 'No pudimos agregar el producto. Comprueba la cantidad e inténtalo de nuevo.');
  }

  function save(product: ProductSummary) {
    if (!session) {
      rememberSavedProduct(product.id);
      router.push(savedLogin(product.id));
      return;
    }
    if (!client || !favorites.data) return;
    const adding = !saved.has(product.id);
    void action(`favorite:${product.id}`, async () => {
      await apiRequest(`/customer/favorites/${product.id}`, {}, session.meta.csrfToken, adding ? 'PUT' : 'DELETE');
      setChanges((current) => new Map(current).set(product.id, adding));
      favorites.reload();
    }, adding ? 'Producto guardado.' : 'Producto quitado de Guardados.', 'No pudimos actualizar Guardados. Inténtalo de nuevo.', true);
  }

  return (
    <CatalogActionContext.Provider value={!loading && (!session || client) ? {
      saved, pending, add, save, favoritesReady: !client || !!favorites.data,
    } : null}>
      {favorites.error && <p className="notice" role="alert">
        No cargaron tus guardados. <PixelButton icon="refresh" type="button" onClick={favorites.reload}>Reintentar</PixelButton>
      </p>}
      {children}
    </CatalogActionContext.Provider>
  );
}

export function ProductActions({ product, available }: { product: ProductSummary; available: boolean }) {
  const actions = useContext(CatalogActionContext);
  if (!actions) return null;
  const saved = actions.saved.has(product.id);
  const adding = actions.pending.has(`cart:${product.id}`);
  const saving = actions.pending.has(`favorite:${product.id}`);
  return (
    <div className="product-card-actions">
      <PixelButton icon="add-product" variant="accent" size="sm" type="button"
        disabled={!available || adding} aria-busy={adding} onClick={(event) => actions.add(product, event.currentTarget)}>
        Agregar
      </PixelButton>
      <FavoriteHeart name={product.name} saved={saved} disabled={saving || !actions.favoritesReady} onClick={() => actions.save(product)} />
    </div>
  );
}

export function FavoriteHeart({ name, saved, disabled, onClick }: { name: string; saved: boolean; disabled?: boolean; onClick: () => void }) {
  return <button className="btn btn-secondary favorite-heart" type="button" aria-pressed={saved}
    aria-label={saved ? `Quitar ${name} de Guardados` : `Guardar ${name}`}
    disabled={disabled} onClick={onClick}>
    <span aria-hidden="true" className="favorite-heart-glyph" />
  </button>;
}
