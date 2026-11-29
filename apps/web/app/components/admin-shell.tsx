'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from './auth-provider';
import { PixelIcon } from './pixel-icon';

const sections = [
  { href: '/admin/productores', label: 'Productores', icon: 'producers' },
  { href: '/admin/productos', label: 'Productos', icon: 'catalog' },
  { href: '/admin/usuarios', label: 'Usuarios', icon: 'account' },
] as const;

export function AdminShell({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const pathname = usePathname();
  if (session?.data.role !== 'admin') return children;
  return (
    <div className="producer-shell admin-shell">
      <aside className="producer-sidebar" aria-label="Administración">
        <div className="producer-sidebar-name"><PixelIcon name="administration" variant="on-dark" /><strong>Administración</strong></div>
        <nav aria-label="Secciones de administración">
          {sections.map(({ href, label, icon }) => (
            <Link href={href} key={href} prefetch={false}
              aria-current={pathname === href || pathname.startsWith(href + '/') ? 'page' : undefined}>
              <PixelIcon name={icon} variant="on-dark" /><span>{label}</span>
            </Link>
          ))}
          <Link href="/cuenta" prefetch={false}><PixelIcon name="account" variant="on-dark" /><span>Mi cuenta</span></Link>
        </nav>
      </aside>
      <div className="producer-workspace">{children}</div>
    </div>
  );
}
