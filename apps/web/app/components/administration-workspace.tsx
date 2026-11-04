'use client';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import Image from 'next/image';
import {
  z,
  producerPrivateSchema,
  adminUserSchema,
  producerStatusInputSchema,
  type ProducerPrivate,
} from '@agroconecta/contracts';
import { apiBase, apiRequest, ApiError, useAuth } from './auth-provider';
import { WorkspaceAccess, producerStates, useRemote } from './workspace-access';
const meta = z.object({
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  totalPages: z.number(),
});
const usersSchema = z.object({ data: z.array(adminUserSchema), meta });
const producersSchema = z.object({ data: z.array(producerPrivateSchema), meta });
const detailSchema = z.object({ data: producerPrivateSchema });

function ProducerReview({ id, updated }: { id: string; updated: () => void }) {
  const { session, refresh } = useAuth();
  const { data, error: loadError, reload } = useRemote(`/admin/producers/${id}`, detailSchema);
  const [saved, setSaved] = useState<ProducerPrivate | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const profile = saved && (!data || saved.version >= data.data.version) ? saved : data?.data;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || busy) return;
    const values = new FormData(event.currentTarget);
    const parsed = producerStatusInputSchema.safeParse({
      version: profile.version,
      status: values.get('status'),
      ...(values.get('reason') ? { reason: values.get('reason') } : {}),
    });
    setError('');
    setNotice('');
    if (!parsed.success) {
      setError('Selecciona una acción e indica un motivo para rechazar o suspender.');
      return;
    }
    if (
      !window.confirm(
        `¿Confirmas cambiar el estado de ${profile.businessName} a «${producerStates[parsed.data.status]}»?`,
      )
    )
      return;
    setBusy(true);
    try {
      const result = detailSchema.parse(
        await apiRequest(
          `/admin/producers/${id}/status`,
          parsed.data,
          session!.meta.csrfToken,
          'PATCH',
        ),
      );
      setSaved(result.data);
      setNotice('Estado actualizado y registrado.');
      updated();
    } catch (failure) {
      setError(
        failure instanceof ApiError && failure.status === 409
          ? 'El estado o la versión cambiaron. No se aplicó esta acción. Recarga y vuelve a revisar antes de confirmar.'
          : 'No pudimos actualizar el estado. Comprueba tu sesión y vuelve a intentarlo.',
      );
      void refresh();
    } finally {
      setBusy(false);
    }
  }
  if (loadError)
    return (
      <section className="account-card">
        <p role="alert">{loadError}</p>
        <button onClick={reload}>Reintentar</button>
      </section>
    );
  if (!profile) return <p role="status">Cargando revisión…</p>;
  return (
    <section className="account-card">
      <h2>Revisar: {profile.businessName}</h2>
      <Link href={`/admin/productos?productor=${profile.id}`}>Ver productos de este productor</Link>
      <p>
        <strong>{producerStates[profile.approvalStatus]}</strong> · Versión {profile.version}
      </p>
      <dl className="review-details">
        <dt>Descripción</dt>
        <dd>{profile.description || 'Sin descripción'}</dd>
        <dt>Ubicación</dt>
        <dd>{profile.location}</dd>
        <dt>Contacto público</dt>
        <dd>{profile.publicContact || 'Sin contacto público'}</dd>
      </dl>
      {profile.photo && (
        <Image
          src={`${apiBase}${profile.photo.url}`}
          width={160}
          height={160}
          unoptimized
          alt="Foto del productor en revisión"
          className="profile-photo"
        />
      )}
      {['pending', 'approved'].includes(profile.approvalStatus) ? (
        <form key={profile.version} onSubmit={submit} aria-busy={busy}>
          <div className="field">
            <label htmlFor="status">Acción</label>
            <select id="status" name="status" disabled={busy}>
              {profile.approvalStatus === 'pending' ? (
                <>
                  <option value="approved">Aprobar</option>
                  <option value="rejected">Rechazar</option>
                </>
              ) : (
                <option value="suspended">Suspender</option>
              )}
            </select>
          </div>
          <div className="field">
            <label htmlFor="reason">Motivo (obligatorio para rechazo o suspensión)</label>
            <textarea name="reason" id="reason" maxLength={1000} disabled={busy} />
          </div>
          <button disabled={busy} type="submit">
            {busy ? 'Guardando…' : 'Confirmar cambio de estado'}
          </button>
        </form>
      ) : (
        <p className="notice">No hay otras transiciones habilitadas para este estado.</p>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      <button
        className="secondary"
        disabled={busy}
        onClick={() => {
          setSaved(null);
          setNotice('');
          setError('');
          reload();
        }}
      >
        Recargar estado
      </button>
    </section>
  );
}
function Administration({
  initialTab,
  initialId,
}: {
  initialTab: 'producers' | 'users';
  initialId: string;
}) {
  const [tab, setTab] = useState<'producers' | 'users'>(initialTab);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState(initialId ? '' : 'pending');
  const [selected, setSelected] = useState(initialId);
  return (
    <>
      <div className="account-heading">
        <h1>Administración</h1>
        <Link href="/cuenta">Mi cuenta</Link>
      </div>
      <div className="workspace-actions">
        <button
          className={tab === 'producers' ? '' : 'secondary'}
          onClick={() => {
            setTab('producers');
            setPage(1);
          }}
        >
          Productores
        </button>
        <button
          className={tab === 'users' ? '' : 'secondary'}
          onClick={() => {
            setTab('users');
            setPage(1);
            setSelected('');
          }}
        >
          Usuarios
        </button>
      </div>
      {tab === 'producers' ? (
        <>
          <div className="field">
            <label htmlFor="filter">Estado de los productores</label>
            <select
              id="filter"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
                setSelected('');
              }}
            >
              <option value="">Todos</option>
              {Object.entries(producerStates).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <ProducersList page={page} status={status} setPage={setPage} selected={selected} />
        </>
      ) : (
        <UsersList page={page} setPage={setPage} />
      )}
    </>
  );
}
function Pagination({
  page,
  totalPages,
  setPage,
}: {
  page: number;
  totalPages: number;
  setPage: (page: number) => void;
}) {
  return (
    <nav className="workspace-actions" aria-label="Paginación">
      <button className="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
        Anterior
      </button>
      <span>
        Página {page} · {totalPages || 0} páginas
      </span>
      <button className="secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
        Siguiente
      </button>
    </nav>
  );
}
function ProducersList({
  page,
  status,
  setPage,
  selected,
}: {
  page: number;
  status: string;
  setPage: (page: number) => void;
  selected: string;
}) {
  const { data, error, reload } = useRemote(
    `/admin/producers?page=${page}&pageSize=10${status ? `&status=${status}` : ''}`,
    producersSchema,
  );
  return (
    <>
      <section className="account-card">
        <h2>Productores</h2>
        {error ? (
          <p role="alert">{error}</p>
        ) : !data ? (
          <p role="status">Cargando productores…</p>
        ) : (
          <>
            <p>{data.meta.total} productores encontrados.</p>
            {!data.data.length && <p>No hay productores para esta página y estado.</p>}
            <ul className="workspace-list">
              {data.data.map((profile) => (
                <li key={profile.id}>
                  <strong>{profile.businessName}</strong>
                  <span>
                    {profile.location} · {producerStates[profile.approvalStatus]}
                  </span>
                  <Link className="button secondary" href={`/admin/productores/${profile.id}`}>
                    Revisar <span className="visually-hidden">{profile.businessName}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination page={page} totalPages={data.meta.totalPages} setPage={setPage} />
          </>
        )}
        <button className="secondary" onClick={reload}>
          Actualizar lista
        </button>
      </section>
      {selected && <ProducerReview key={selected} id={selected} updated={reload} />}
    </>
  );
}
function UsersList({ page, setPage }: { page: number; setPage: (page: number) => void }) {
  const { data, error, reload } = useRemote(`/admin/users?page=${page}&pageSize=10`, usersSchema);
  return (
    <section className="account-card">
      <h2>Usuarios</h2>
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <p role="status">Cargando usuarios…</p>
      ) : (
        <>
          <p>{data.meta.total} usuarios encontrados.</p>
          {!data.data.length && <p>No hay usuarios en esta página.</p>}
          <ul className="workspace-list">
            {data.data.map((user) => (
              <li key={user.id}>
                <strong>{user.name}</strong>
                <span>{user.email}</span>
                <span>
                  {{ client: 'Cliente', producer: 'Productor', admin: 'Administrador' }[user.role]}{' '}
                  · {user.active ? 'Cuenta activa' : 'Cuenta desactivada'}
                  {user.producerStatus && ` · ${producerStates[user.producerStatus]}`}
                </span>
                <span>
                  Creación:{' '}
                  {new Date(user.createdAt).toLocaleString('es-DO', {
                    timeZone: 'America/Santo_Domingo',
                  })}
                </span>
              </li>
            ))}
          </ul>
          <Pagination page={page} totalPages={data.meta.totalPages} setPage={setPage} />
        </>
      )}
      <button className="secondary" onClick={reload}>
        Actualizar lista
      </button>
    </section>
  );
}
export function AdministrationWorkspace({
  initialTab = 'users',
  initialId = '',
}: {
  initialTab?: 'producers' | 'users';
  initialId?: string;
}) {
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <WorkspaceAccess role="admin">
        <Administration initialTab={initialTab} initialId={initialId} />
      </WorkspaceAccess>
    </main>
  );
}
