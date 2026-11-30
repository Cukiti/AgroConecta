'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { cartSchema } from '@agroconecta/contracts';
import { AccessibilityControls, useAccessibilitySettings } from './accessibility-menu';
import { useAuth } from './auth-provider';
import { cartSnapshot, subscribeCart } from './cart-cue';
import { useUnreadThreads } from './inbox-workspace';
import { useNotificationBadge } from './notifications-workspace';
import type { PixelName } from './pixel-assets';
import { PixelButton } from './pixel-controls';
import { PixelIcon } from './pixel-icon';
import { useShopping } from './shopping-access';
import { Modal } from './ui';
import { useRemote } from './workspace-access';

type Destination = {
  href: string;
  label: string;
  icon: PixelName | 'bell';
  exact?: boolean;
  count?: number;
  cueVersion?: number;
};

const market: Destination = { href: '/productos', label: 'Productos', icon: 'catalog' };
const farms: Destination = { href: '/productores', label: 'Productores', icon: 'producers' };
const account: Destination = { href: '/cuenta', label: 'Mi cuenta', icon: 'account', exact: true };
const panel: Destination = { href: '/productor', label: 'Mi panel', icon: 'account', exact: true };
const review: Destination = { href: '/admin/productores', label: 'Revisar', icon: 'administration' };
const login: Destination = { href: '/iniciar-sesion', label: 'Iniciar sesión', icon: 'login', exact: true };
const register: Destination = { href: '/registro', label: 'Crear cuenta', icon: 'register', exact: true };
const customerOrders: Destination = { href: '/cuenta/pedidos', label: 'Pedidos', icon: 'review' };
const savedProducts: Destination = { href: '/cuenta/guardados', label: 'Guardados', icon: 'save' };
const producerOrders: Destination = { href: '/productor/pedidos', label: 'Pedidos', icon: 'review' };
const producerProducts: Destination = { href: '/productor/productos', label: 'Productos', icon: 'catalog' };
const adminProducts: Destination = { href: '/admin/productos', label: 'Productos', icon: 'catalog' };
const adminUsers: Destination = { href: '/admin/usuarios', label: 'Usuarios', icon: 'account' };

function NavLink({
  item, pathname, iconOnly, onClick,
}: {
  item: Destination;
  pathname: string;
  iconOnly?: boolean;
  onClick?: () => void;
}) {
  const active = pathname === item.href || (!item.exact && pathname.startsWith(item.href + '/'));
  return (
    <Link
      href={item.href}
      prefetch={false}
      onClick={onClick}
      className="header-link"
      data-icon-only={iconOnly || undefined}
      aria-current={active ? 'page' : undefined}
      aria-label={item.count ? `${item.label} ${item.count}` : item.label}
      title={item.label}
    >
      <span className="nav-icon">
        {item.icon === 'bell' ? <span className="nav-glyph nav-bell" aria-hidden="true" /> : <PixelIcon name={item.icon} />}
      </span>
      <span className="nav-label">{item.label}</span>
      {Boolean(item.count) && (
        <span className="nav-count" key={item.cueVersion} data-bump={Boolean(item.cueVersion)} aria-hidden="true">
          {' '}{item.count}
        </span>
      )}
    </Link>
  );
}

function TabBar({ items, pathname }: { items: Destination[]; pathname: string }) {
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!nav.current) return;
    const element = nav.current;
    const observer = new ResizeObserver(() => {
      document.documentElement.style.setProperty('--mobile-nav-height', `${element.offsetHeight}px`);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty('--mobile-nav-height');
    };
  }, []);
  return (
    <nav className="mobile-tabbar" aria-label="Accesos de mi cuenta" ref={nav}>
      {items.map((item) => <NavLink key={item.href} item={item} pathname={pathname} />)}
    </nav>
  );
}

export function SiteHeader() {
  const settings = useAccessibilitySettings();
  const pathname = usePathname();
  const router = useRouter();
  const { session, loading, isGuest, verificationFailed, logout } = useAuth();
  const shopping = useShopping().data?.data.enabled === true;
  const role = session?.data.role;
  const buyer = shopping && role === 'client';
  const shoppingRole = shopping && (role === 'client' || role === 'producer') ? role : null;
  const revision = useSyncExternalStore(subscribeCart, cartSnapshot, () => 0);
  const identity = session?.data.id;
  const { data: cartData, reload } = useRemote(buyer ? '/customer/cart' : null, cartSchema, undefined, true, identity);
  const reloadCart = useRef(reload);
  const unread = useUnreadThreads(shoppingRole, identity);
  const notifications = useNotificationBadge(role === 'admin' || role === 'producer' || buyer, identity);
  const [menu, setMenu] = useState<'account' | 'mobile' | null>(null);
  const [accessibility, setAccessibility] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { reloadCart.current = reload; });
  useEffect(() => { if (revision) reloadCart.current(); }, [revision]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const cart: Destination = {
    href: '/carrito',
    label: 'Carrito',
    icon: 'add-product',
    count: cartData?.data.reduce((total, group) => total + group.items.length, 0),
    cueVersion: revision,
  };
  const messages: Destination = {
    href: role === 'producer' ? '/productor/mensajes' : '/cuenta/mensajes',
    label: 'Mensajes',
    icon: 'edit',
    count: unread,
  };
  const notification: Destination = {
    href: '/notificaciones', label: 'Notificaciones', icon: 'bell', count: notifications,
  };
  const notificationLinks = notifications === undefined ? [] : [notification];
  const tabAccount = { ...account, label: 'Cuenta' };
  const tabs: Destination[] = role === 'admin'
    ? [{ ...review, label: 'Productores' }, adminProducts, adminUsers, tabAccount]
    : role === 'producer'
      ? [{ ...panel, label: 'Panel' }, producerProducts, ...(shopping ? [producerOrders, messages] : []), tabAccount]
      : role === 'client'
        ? [{ href: '/', label: 'Inicio', icon: 'brand-tree', exact: true }, market, ...(shopping ? [cart, customerOrders] : []), tabAccount]
        : [];
  const accountLinks: Destination[] = role === 'admin'
    ? [account, { ...review, label: 'Revisar fincas' }, { ...adminProducts, label: 'Moderar productos' }, adminUsers, ...notificationLinks]
    : role === 'producer'
      ? [account, panel, { ...producerProducts, label: 'Mis productos' }, ...notificationLinks,
        { href: '/productor/perfil', label: 'Perfil', icon: 'account' },
        ...(shopping ? [producerOrders, messages,
          { href: '/productor/entregas', label: 'Entregas y retiro', icon: 'next' as const },
          { href: '/productor/cotizaciones', label: 'Cotizaciones', icon: 'view' as const }] : [])]
      : role === 'client' ? [account, ...(buyer ? [cart, customerOrders, savedProducts, messages, ...notificationLinks] : [])]
        : isGuest ? [login, register] : verificationFailed ? [login] : [];
  const initials = session?.data.name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join('').toUpperCase();
  const closeMenu = () => setMenu(null);

  async function leave() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await logout();
      closeMenu();
      router.replace('/iniciar-sesion');
    } catch {
      setError('No pudimos cerrar la sesión. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="site-header" data-scrolled={scrolled}>
        <div className="header-inner">
          <Link href="/" className="brand" aria-label="AgroConecta, inicio">
            <span className="brand-icon" aria-hidden="true"><PixelIcon name="brand-tree" /></span>
            <span className="brand-wordmark">AgroConecta</span>
          </Link>
          <nav className="desktop-navigation" aria-label="Navegación principal">
            <div className="header-market">
              <NavLink item={market} pathname={pathname} />
              <NavLink item={farms} pathname={pathname} />
            </div>
            <div className="header-actions">
              {buyer && <NavLink item={cart} pathname={pathname} iconOnly />}
              {shoppingRole && <NavLink item={messages} pathname={pathname} iconOnly />}
              {notifications !== undefined && <NavLink item={notification} pathname={pathname} iconOnly />}
              <button className="btn btn-ghost header-trigger" type="button" aria-label="Accesibilidad" title="Accesibilidad" aria-haspopup="dialog" onClick={() => setAccessibility(true)}>
                <span className="nav-glyph nav-accessibility" aria-hidden="true" />
              </button>
              {session ? (
                <button className="btn btn-ghost header-trigger" type="button" aria-label={initials ? `Menú de mi cuenta · ${initials}` : 'Menú de mi cuenta'} title="Mi cuenta" aria-haspopup="dialog" onClick={() => setMenu('account')}>
                  <span className="nav-avatar" aria-hidden="true">{initials}</span>
                </button>
              ) : <>
                {(isGuest || verificationFailed) && <NavLink item={login} pathname={pathname} />}
                {isGuest && <NavLink item={register} pathname={pathname} />}
              </>}
            </div>
          </nav>
          <nav className="mobile-navigation" aria-label="Navegación principal">
            {buyer && <NavLink item={cart} pathname={pathname} iconOnly />}
            <button className="btn btn-ghost header-trigger" type="button" aria-label="Abrir menú" title="Abrir menú" aria-haspopup="dialog" onClick={() => setMenu('mobile')}>
              <span className="nav-glyph nav-hamburger" aria-hidden="true" />
            </button>
          </nav>
          {loading && <span className="visually-hidden" role="status">Comprobando sesión</span>}
        </div>
      </header>
      {tabs.length > 0 && <TabBar items={tabs} pathname={pathname} />}
      <Modal title={menu === 'account' ? 'Mi cuenta' : 'Menú'} open={!!menu} onDismiss={closeMenu} placement={menu === 'mobile' ? 'end' : 'popover'}>
        {menu && <nav className="header-menu-list" aria-label={menu === 'mobile' ? 'Menú de navegación' : 'Opciones de mi cuenta'}>
          {(menu === 'mobile' ? [market, farms, ...accountLinks] : accountLinks).map((item) => (
            <NavLink key={item.href} item={item} pathname={pathname} onClick={closeMenu} />
          ))}
          <PixelButton icon="account" variant="ghost" type="button" aria-haspopup="dialog" onClick={() => setAccessibility(true)}>Accesibilidad</PixelButton>
          {session && <PixelButton icon="logout" variant="secondary" type="button" aria-busy={busy} disabled={busy} onClick={() => void leave()}>Cerrar sesión</PixelButton>}
        </nav>}
        {error && <p className="form-error" role="alert">{error}</p>}
      </Modal>
      <Modal title="Accesibilidad" open={accessibility} onDismiss={() => setAccessibility(false)} placement="popover">
        <AccessibilityControls {...settings} />
      </Modal>
    </>
  );
}
