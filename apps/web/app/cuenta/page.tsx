'use client';
import { PixelButton, PixelLink } from '../components/pixel-controls';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '../components/auth-provider';
import { useShopping } from '../components/shopping-access';
const states = {
  pending: 'Pendiente de aprobación',
  approved: 'Aprobado',
  rejected: 'No aprobado',
  suspended: 'Suspendido',
};
export default function AccountPage() {
  const { session, loading, error, refresh, logout } = useAuth();
  const shopping = useShopping().data?.data.enabled;
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const router = useRouter();
  async function leave() {
    setBusy(true);
    setFailure('');
    try {
      await logout();
      router.replace('/iniciar-sesion');
    } catch {
      setFailure('No pudimos cerrar la sesión. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }
  if (loading)
    return (
      <main id="contenido" tabIndex={-1} className="account-main">
        <p role="status">Comprobando tu sesión…</p>
      </main>
    );
  if (!session)
    return (
      <main id="contenido" tabIndex={-1} className="auth-main">
        <section className="auth-card">
          <p className="eyebrow">TU CUENTA</p>
          <h1>Inicia sesión para continuar</h1>
          <p>{error || 'Accede a tu cuenta de AgroConecta para ver tu información.'}</p>
          {error && (
            <PixelButton icon="refresh" className="secondary" onClick={() => void refresh()}>
              Volver a comprobar
            </PixelButton>
          )}
          <PixelLink icon="login" className="button full" href="/iniciar-sesion">
            Iniciar sesión
          </PixelLink>
        </section>
      </main>
    );
  const user = session.data;
  const role =
    user.role === 'producer' ? 'Productor' : user.role === 'admin' ? 'Administrador' : 'Cliente';
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <div className="account-heading">
        <div>
          <h1>Hola, {user.name}</h1>
          <p className="muted">
            {user.role === 'producer'
              ? 'Tu siguiente paso está en el panel: publicar y atender pedidos.'
              : user.role === 'admin'
                ? 'Tu siguiente paso es revisar las cuentas que esperan aprobación.'
                : 'Tu siguiente paso es el mercado o el seguimiento de tus pedidos.'}
          </p>
        </div>
        <span className="badge">{role}</span>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <section className="account-card">
        <h2>Información de tu cuenta</h2>
        <dl>
          <div>
            <dt>Nombre</dt>
            <dd>{user.name}</dd>
          </div>
          <div>
            <dt>Correo electrónico</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Tipo de cuenta</dt>
            <dd>{role}</dd>
          </div>
          {user.producerStatus && (
            <div>
              <dt>Estado del productor</dt>
              <dd>{states[user.producerStatus]}</dd>
            </div>
          )}
        </dl>
      </section>
      <section className="notice account-notice">
        <h2>
          {user.role === 'producer'
            ? 'Tu cuenta de productor'
            : user.role === 'admin'
              ? 'Acceso administrativo'
              : 'Tu cuenta de cliente'}
        </h2>
        <p>
          {user.role === 'producer'
            ? user.producerStatus === 'pending'
              ? 'Tu cuenta está pendiente. Puedes publicar, pero el mercado no muestra esa mercancía hasta que te aprueben.'
              : user.producerStatus === 'suspended' || user.producerStatus === 'rejected'
                ? 'Tu cuenta no puede publicar ahora. Puedes consultar lo que ya guardaste.'
                : 'Tu cuenta está aprobada. Lo que publiques como público sale al mercado.'
            : user.role === 'admin'
              ? 'Aprueba productores para que sus fincas y productos se vean. También puedes ocultar un producto.'
              : 'Puedes mirar el mercado sin publicar. Tus pedidos y el chat quedan en tu cuenta.'}
        </p>
        {shopping && user.role === 'producer' && (
          <PixelLink icon="account" className="button screen-save" href="/productor">
            Panel del productor
          </PixelLink>
        )}
        {user.role === 'producer' && (
          <p>
            <PixelLink icon="account" href="/productor/perfil">
              Consultar mi perfil
            </PixelLink>
          </p>
        )}
        {user.role === 'admin' && (
          <PixelLink icon="administration" className="button screen-save" href="/admin/productores">
            Administrar usuarios y productores
          </PixelLink>
        )}
        {user.role === 'producer' && (
          <p>
            <PixelLink icon="catalog" href="/productor/productos">
              Mis productos e inventario
            </PixelLink>
          </p>
        )}
        {shopping && user.role === 'client' && (
          <PixelLink icon="view" className="button screen-save" href="/cuenta/pedidos">
            Mis pedidos
          </PixelLink>
        )}
        {user.role === 'admin' && (
          <p>
            <PixelLink icon="administration" href="/admin/productos">
              Moderar productos
            </PixelLink>
          </p>
        )}
      </section>
      <p>
        <PixelLink icon="producers" href="/productores">
          Explorar productores y catálogos
        </PixelLink>
      </p>
      {failure && (
        <p role="alert" className="form-error">
          {failure}
        </p>
      )}
      <PixelButton
        icon="logout"
        pixelState={busy ? 'pending' : failure ? 'error' : 'idle'}
        className="secondary"
        disabled={busy}
        onClick={() => void leave()}
      >
        {busy ? 'Cerrando sesión…' : 'Cerrar sesión'}
      </PixelButton>
    </main>
  );
}
