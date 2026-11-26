'use client';
import { PixelLink } from './pixel-controls';

import Link from 'next/link';
import { useEffect, useRef, useSyncExternalStore, useState } from 'react';
import { cartSchema } from '@agroconecta/contracts';
import { useAuth } from './auth-provider';
import { cartSnapshot, subscribeCart } from './cart-cue';
import { PixelIcon } from './pixel-icon';
import { useShopping } from './shopping-access';
import { useClientReady } from './use-client-ready';
import { MessageCue } from './inbox-workspace';
import { NotificationLink } from './notifications-workspace';
import { useRemote } from './workspace-access';

function CartCue() {
  const revision = useSyncExternalStore(subscribeCart, cartSnapshot, () => 0);
  const { data, reload } = useRemote('/customer/cart', cartSchema);
  const reloadRef = useRef(reload);
  const ready = useClientReady();
  const [shown, setShown] = useState(0);
  const live = data ? data.data.reduce((total, group) => total + group.items.length, 0) : shown;
  if (data && live !== shown) setShown(live);
  useEffect(() => {
    reloadRef.current = reload;
  });
  useEffect(() => {
    if (revision === 0) return;
    reloadRef.current();
  }, [revision]);
  if (!ready || live < 1) return null;
  return <span className="cue">{live}</span>;
}

import { AccessibilityMenu } from './accessibility-menu';

export function SiteHeader() {
  const { session, loading } = useAuth();
  const shopping = useShopping().data?.data.enabled;
  return (
    <header className="site-header">
      <Link href="/" className="brand pixel-control" aria-label="AgroConecta, inicio">
        <span className="brand-icon" aria-hidden="true">
          <PixelIcon name="brand-tree" />
        </span>
        AgroConecta
      </Link>
      <nav aria-label="Navegación principal">
        <AccessibilityMenu />
        <PixelLink icon="catalog" href="/productos">
          Productos
        </PixelLink>
        <PixelLink icon="producers" href="/productores">
          Productores
        </PixelLink>
        {shopping && session?.data.role === 'client' && (
          <PixelLink icon="catalog" href="/carrito">
            Carrito
            <CartCue />
          </PixelLink>
        )}
        {shopping && (session?.data.role === 'client' || session?.data.role === 'producer') && (
          <PixelLink
            icon="edit"
            href={session.data.role === 'client' ? '/cuenta/mensajes' : '/productor/mensajes'}
          >
            Mensajes
            <MessageCue role={session.data.role} />
          </PixelLink>
        )}
        {shopping && (session?.data.role === 'client' || session?.data.role === 'producer') && (
          <NotificationLink key={session.data.id} />
        )}
        {session?.data.role === 'producer' && (
          <PixelLink icon="account" href="/productor">
            Mi panel
          </PixelLink>
        )}
        {session?.data.role === 'admin' && (
          <PixelLink icon="administration" href="/admin/productores">
            Revisar
          </PixelLink>
        )}
        {session ? (
          <PixelLink icon="account" className="nav-account" href="/cuenta">
            Mi cuenta
          </PixelLink>
        ) : (
          <>
            <PixelLink icon="login" href="/iniciar-sesion">
              Iniciar sesión
            </PixelLink>
            <PixelLink icon="register" className="button small" href="/registro">
              Crear cuenta
            </PixelLink>
          </>
        )}
        {loading && (
          <span className="visually-hidden" role="status">
            Comprobando sesión
          </span>
        )}
      </nav>
    </header>
  );
}
