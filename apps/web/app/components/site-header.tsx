'use client';
import { PixelLink } from './pixel-controls';

import Link from 'next/link';
import { useAuth } from './auth-provider';
import { PixelIcon } from './pixel-icon';
import { useShopping } from './shopping-access';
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
        <PixelLink icon="producers" href="/productores">
          Productores
        </PixelLink>
        {shopping && (
          <PixelLink icon="catalog" href="/productos">
            Productos
          </PixelLink>
        )}
        {shopping && session?.data.role === 'client' && (
          <PixelLink icon="catalog" href="/carrito">
            Carrito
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
