'use client';

import Link from 'next/link';
import { cartSchema, favoriteListSchema, orderListSchema } from '@agroconecta/contracts';
import { useUnreadThreads } from './inbox-workspace';
import { useNotificationBadge } from './notifications-workspace';
import { PixelIcon } from './pixel-icon';
import { PixelLink } from './pixel-controls';
import { LIVE_REFRESH_MS, useRemote } from './workspace-access';

export function CustomerShortcuts({ identity, shopping }: { identity: string; shopping: boolean }) {
  const { data: orders } = useRemote(shopping ? '/customer/orders?view=open&pageSize=1' : null, orderListSchema, LIVE_REFRESH_MS, true, identity);
  const unread = useUnreadThreads(shopping ? 'client' : null, identity);
  const { data: favorites } = useRemote(shopping ? '/customer/favorites' : null, favoriteListSchema, LIVE_REFRESH_MS, true, identity);
  const { data: cart } = useRemote(shopping ? '/customer/cart' : null, cartSchema, LIVE_REFRESH_MS, true, identity);
  const notifications = useNotificationBadge(shopping, identity);
  const tiles = [
    { title: 'Pedidos en curso', href: '/cuenta/pedidos?vista=en-curso', icon: 'review', count: orders?.meta.total },
    { title: 'Mensajes sin leer', href: '/cuenta/mensajes', icon: 'edit', count: unread },
    { title: 'Guardados', href: '/cuenta/guardados', icon: 'save', count: favorites?.data.length },
    { title: 'Carrito', href: '/carrito', icon: 'add-product', count: cart?.data.reduce((sum, group) => sum + group.items.length, 0) },
  ] as const;
  return <nav className="client-shortcuts" aria-label="Accesos de mi cuenta de cliente">
    {shopping && <div className="client-shortcut-grid">
      {tiles.map((tile) => <Link className="ui-card client-shortcut" key={tile.href} href={tile.href} prefetch={false}>
        <PixelIcon name={tile.icon} />
        <span>{tile.title}</span>
        {tile.count !== undefined && <strong className="client-shortcut-count">{tile.count}</strong>}
      </Link>)}
    </div>}
    <div className="workspace-actions client-shortcut-links">
      {notifications !== undefined && <PixelLink icon="confirm-state" href="/notificaciones">Notificaciones</PixelLink>}
      {shopping && <PixelLink icon="view" href="/cotizaciones">Cotizaciones</PixelLink>}
      <PixelLink icon="catalog" href="/productos">Mercado</PixelLink>
      <PixelLink icon="producers" href="/productores">Productores</PixelLink>
    </div>
  </nav>;
}
