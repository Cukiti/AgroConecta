'use client';

import Image from 'next/image';
import { useState } from 'react';
import producerArt from '../../public/personajes/productor-idle.webp';
import { useAuth } from './auth-provider';
import { PixelButton, PixelLink } from './pixel-controls';
import { useShopping } from './shopping-access';

export function HomeSellAction({ callout = false }: { callout?: boolean }) {
  const { session, isGuest } = useAuth();
  const producer = session?.data.role === 'producer' &&
    (session.data.producerStatus === 'pending' || session.data.producerStatus === 'approved');
  if (!isGuest && !producer) return null;

  const action = (
    <PixelLink icon={producer ? 'add-product' : 'register'} variant="accent" className="home-sell-link"
      href={producer ? '/productor/productos/nuevo' : '/registro?rol=productor'}>
      {producer ? 'Vender mi cosecha' : 'Crear cuenta de productor'}
    </PixelLink>
  );

  if (!callout) return action;
  return (
    <section className="home-sell" aria-labelledby="home-sell-title">
      <div>
        <h2 id="home-sell-title">Tu cosecha tiene un lugar en AgroConecta</h2>
        <p>Publica por caja, saco, docena o unidad.</p>
        {action}
      </div>
      <Image src={producerArt} alt="" sizes="(max-width: 760px) 94px, 180px" placeholder="blur" />
    </section>
  );
}

export function HomeAccountAction() {
  const { session, loading, verificationFailed, refresh } = useAuth();
  const [checking, setChecking] = useState(false);
  const role = session?.data.role;
  const shopping = useShopping().data?.data.enabled;
  const panel = role === 'producer' && shopping === true;

  async function retry() {
    setChecking(true);
    try {
      await refresh();
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="hero-account-action">
      {loading ? (
        <span className="visually-hidden" role="status">
          Comprobando sesión…
        </span>
      ) : role ? (
        <PixelLink icon="account" className="text-link"
          href={panel ? '/productor' : role === 'admin' ? '/admin/productores' : '/cuenta'}>
          {panel ? 'Mi panel' : role === 'admin' ? 'Administración' : 'Mi cuenta'}
        </PixelLink>
      ) : verificationFailed ? (
        <PixelButton
          icon="refresh"
          className="secondary"
          type="button"
          disabled={checking}
          onClick={() => void retry()}
        >
          {checking ? 'Comprobando sesión…' : 'Comprobar sesión'}
        </PixelButton>
      ) : (
        <PixelLink icon="login" href="/iniciar-sesion" className="text-link">
          Ya tengo cuenta
        </PixelLink>
      )}
    </div>
  );
}
