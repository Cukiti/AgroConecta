'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { orderListSchema, producerPrivateSchema, z } from '@agroconecta/contracts';
import { useAuth } from './auth-provider';
import { useUnreadThreads } from './inbox-workspace';
import { PixelIcon } from './pixel-icon';
import { useShopping } from './shopping-access';
import { LIVE_REFRESH_MS, useRemote } from './workspace-access';

const profileSchema = z.object({ data: producerPrivateSchema });
const destinations = [
  { href: '/productor', label: 'Resumen', icon: 'brand-tree' },
  { href: '/productor/productos', label: 'Productos', icon: 'catalog' },
  { href: '/productor/pedidos', label: 'Pedidos', icon: 'review', shopping: true, badge: 'orders' },
  { href: '/productor/mensajes', label: 'Mensajes', icon: 'edit', shopping: true, badge: 'messages' },
  { href: '/productor/entregas', label: 'Entregas y retiro', icon: 'next', shopping: true },
  { href: '/productor/cotizaciones', label: 'Cotizaciones', icon: 'view', shopping: true },
  { href: '/productor/perfil', label: 'Perfil', icon: 'account' },
] as const;

export function ProducerShell({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const pathname = usePathname();
  const identity = session?.data.role === 'producer' ? session.data.id : undefined;
  const shopping = useShopping().data?.data.enabled === true;
  const role = identity && shopping ? 'producer' : null;
  const profile = useRemote(identity ? '/producer/profile' : null, profileSchema, undefined, true, identity).data?.data;
  const messages = useUnreadThreads(role, identity);
  const orders = useRemote(role ? '/producer/orders?status=PENDING&pageSize=1' : null,
    orderListSchema, LIVE_REFRESH_MS, true, identity).data?.meta.total ?? 0;
  if (!identity) return children;
  return (
    <div className="producer-shell">
      <aside className="producer-sidebar">
        {profile && <div className="producer-sidebar-name">
          <PixelIcon name="producers" variant="on-dark" />
          <strong>{profile.businessName}</strong>
        </div>}
        <nav aria-label="Panel del productor">
          {destinations.map((item) => {
            if ('shopping' in item && !shopping) return null;
            const active = item.href === '/productor' ? pathname === item.href
              : pathname === item.href || pathname.startsWith(item.href + '/');
            const badge = 'badge' in item ? item.badge : undefined;
            const count = badge === 'orders' ? orders : badge === 'messages' ? messages : 0;
            return <Link key={item.href} href={item.href} prefetch={false} aria-current={active ? 'page' : undefined}>
              <PixelIcon name={item.icon} variant="on-dark" />
              <span>{item.label}</span>
              {count > 0 && <span className="producer-nav-count">
                {count}<span className="visually-hidden"> {badge === 'orders' ? (count === 1 ? 'pendiente' : 'pendientes') : 'sin leer'}</span>
              </span>}
            </Link>;
          })}
          {profile?.approvalStatus === 'approved' && <Link href={`/productores/${profile.id}`} prefetch={false}>
            <PixelIcon name="view" variant="on-dark" /><span>Ver mi perfil público</span>
          </Link>}
        </nav>
      </aside>
      <div className="producer-workspace">{children}</div>
    </div>
  );
}
