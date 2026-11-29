'use client';
import { PixelButton, PixelLink } from '../components/pixel-controls';

import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { accountNameInputSchema } from '@agroconecta/contracts';
import { apiRequest, ApiError, NetworkError, useAuth } from '../components/auth-provider';
import { useFeedback } from '../components/app-feedback';
import { useShopping } from '../components/shopping-access';
import { CustomerShortcuts } from '../components/customer-shortcuts';
import { StatusChip } from '../components/ui';
const states = {
  pending: 'Pendiente de aprobación',
  approved: 'Aprobado',
  rejected: 'No aprobado',
  suspended: 'Suspendido',
};
export default function AccountPage() {
  const { session, loading, error, refresh, logout } = useAuth();
  const notify = useFeedback();
  const shopping = useShopping().data?.data.enabled;
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState('');
  const renameForm = useRef<HTMLFormElement>(null);
  const [name, setName] = useState(session?.data.name ?? '');
  const [synced, setSynced] = useState(session?.data.name ?? '');
  if (session && synced !== session.data.name) {
    setSynced(session.data.name);
    setName(session.data.name);
  }
  const router = useRouter();
  async function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || saving) return;
    const parsed = accountNameInputSchema.safeParse({ name });
    setFailure('');
    if (!parsed.success) {
      setFailure('Escribe un nombre de hasta 120 caracteres, sin HTML.');
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/auth/account', parsed.data, session.meta.csrfToken, 'PATCH');
      await refresh();
      notify({ message: 'Nombre guardado.', tone: 'success' });
    } catch (err) {
      if (err instanceof NetworkError) {
        notify({ message: 'No se guardó el nombre. Comprueba tu conexión.', tone: 'danger',
          retry: () => renameForm.current?.requestSubmit() });
        return;
      }
      setFailure(
        err instanceof ApiError && err.status === 400
          ? 'Revisa el nombre e inténtalo de nuevo.'
          : 'No se guardó el nombre. Comprueba la sesión.',
      );
    } finally {
      setSaving(false);
    }
  }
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
    <main id="contenido" tabIndex={-1} className={user.role === 'client' ? 'account-main client-account' : 'account-main'}>
      <div className="account-heading">
        {user.role === 'client' && <span className="client-avatar" aria-hidden="true">{user.name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join('').toLocaleUpperCase('es-DO')}</span>}
        <div>
          <h1>Hola, {user.name}</h1>
          <p className="muted">{user.email}</p>
        </div>
        {user.role === 'client' ? <StatusChip tone="info">{role}</StatusChip> : <span className="badge">{role}</span>}
      </div>
      <form ref={renameForm} className="name-row" onSubmit={(event) => void saveName(event)}>
        <div className="field">
          <label htmlFor="account-name">Nombre</label>
          <input
            id="account-name"
            value={name}
            maxLength={120}
            required
            onChange={(event) => {
              setName(event.target.value);
            }}
          />
        </div>
        <PixelButton icon="save" type="submit" aria-busy={saving} disabled={saving || name.trim() === user.name}>
          Guardar nombre
        </PixelButton>
      </form>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {user.role === 'producer' && user.producerStatus && user.producerStatus !== 'approved' && (
        <p className="notice" role="status">
          {user.producerStatus === 'pending'
            ? 'Tu finca aún no es pública. Puedes preparar productos en privado.'
            : 'No puedes publicar ahora. Lo guardado sigue disponible.'}{' '}
          Estado: {states[user.producerStatus]}.
        </p>
      )}
      {user.role === 'admin' ? <nav className="admin-account-links" aria-label="Accesos de administración">
        <section className="account-card"><h2>Gestión</h2><ul>
          <li><PixelLink icon="administration" variant="secondary" href="/admin/productores">Revisar productores</PixelLink></li>
          <li><PixelLink icon="hide" variant="secondary" href="/admin/productos">Moderar productos</PixelLink></li>
          <li><PixelLink icon="account" variant="secondary" href="/admin/usuarios">Usuarios</PixelLink></li>
        </ul></section>
        <section className="account-card"><h2>Mercado público</h2><ul>
          <li><PixelLink icon="catalog" variant="secondary" href="/productos">Mercado</PixelLink></li>
          <li><PixelLink icon="producers" variant="secondary" href="/productores">Directorio de productores</PixelLink></li>
        </ul></section>
      </nav> : user.role === 'client' ? <CustomerShortcuts identity={user.id} shopping={shopping === true} /> : <nav className="action-hub" aria-label="Qué quieres hacer">
        <PixelLink icon="catalog" className="button action-tile" href="/productos">
          Mercado
        </PixelLink>
        <PixelLink icon="producers" className="secondary action-tile" href="/productores">
          Productores
        </PixelLink>
        {shopping && (
          <PixelLink icon="view" className="secondary action-tile" href="/cotizaciones">
            Cotizaciones
          </PixelLink>
        )}
        {shopping && (
          <PixelLink
            icon="edit"
            className="secondary action-tile"
            href="/productor/mensajes"
          >
            Mensajes
          </PixelLink>
        )}
        {shopping && user.role === 'producer' && (
          <PixelLink icon="account" className="button action-tile" href="/productor">
            Panel del productor
          </PixelLink>
        )}
        {user.role === 'producer' &&
          (user.producerStatus === 'pending' || user.producerStatus === 'approved') && (
            <PixelLink
              icon="add-product"
              className="secondary action-tile"
              href="/productor/productos/nuevo"
            >
              Publicar
            </PixelLink>
          )}
        {user.role === 'producer' && (
          <PixelLink icon="catalog" className="secondary action-tile" href="/productor/productos">
            Productos
          </PixelLink>
        )}
        {shopping && user.role === 'producer' && (
          <PixelLink icon="view" className="secondary action-tile" href="/productor/pedidos">
            Pedidos
          </PixelLink>
        )}
        {user.role === 'producer' && (
          <PixelLink icon="account" className="secondary action-tile" href="/productor/perfil">
            Perfil
          </PixelLink>
        )}
      </nav>}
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
