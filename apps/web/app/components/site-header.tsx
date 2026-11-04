'use client';
import Link from 'next/link';
import { useAuth } from './auth-provider';
export function SiteHeader() {
  const { session, loading } = useAuth();
  return (
    <header className="site-header">
      <Link href="/" className="brand" aria-label="AgroConecta, inicio">
        <span className="brand-icon" aria-hidden="true">
          <svg width="25" height="25" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 21V11M12 14C5 14 3 10 3 4c6 0 9 3 9 8M12 10c0-5 3-8 9-8 0 6-3 10-9 10"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        AgroConecta
      </Link>
      <nav aria-label="Navegación principal">
        <Link href="/productores">Productores</Link>
        {session ? (
          <Link className="nav-account" href="/cuenta">
            Mi cuenta
          </Link>
        ) : (
          <>
            <Link href="/iniciar-sesion">Iniciar sesión</Link>
            <Link className="button small" href="/registro">
              Crear cuenta
            </Link>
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
