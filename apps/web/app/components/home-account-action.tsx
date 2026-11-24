'use client';

import { useState } from 'react';
import { useAuth } from './auth-provider';
import { PixelButton, PixelLink } from './pixel-controls';
import { useShopping } from './shopping-access';

function AccountLink({ panel = false }: { panel?: boolean }) {
  return (
    <PixelLink icon="account" href={panel ? '/productor' : '/cuenta'} className="text-link">
      {panel ? 'Mi panel' : 'Mi cuenta'}
    </PixelLink>
  );
}

function ProducerLink() {
  const { data } = useShopping();
  return <AccountLink panel={data?.data.enabled === true} />;
}

export function HomeAccountAction() {
  const { session, loading, verificationFailed, refresh } = useAuth();
  const [checking, setChecking] = useState(false);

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
      ) : session ? (
        session.data.role === 'producer' ? (
          <ProducerLink />
        ) : (
          <AccountLink />
        )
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
