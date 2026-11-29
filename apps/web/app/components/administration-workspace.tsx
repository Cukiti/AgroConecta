'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  adminOverviewSchema, adminProducerSchema, adminUserSchema, producerStatusInputSchema,
  provinceForLocation, uuidSchema, z, type ApprovalStatus, type ProducerStatusInput,
} from '@agroconecta/contracts';
import { AdminPagination, adminPageSchema, adminProductListSchema, initials } from './admin-controls';
import { apiRequest, ApiError, useAuth } from './auth-provider';
import { CatalogPhoto } from './catalog-photo';
import { PixelButton, PixelLink } from './pixel-controls';
import { ScreenLead } from './screen-lead';
import { EmptyState, Modal, StatusChip } from './ui';
import { WorkspaceAccess, producerStates, useRemote } from './workspace-access';

const usersSchema = z.object({ data: z.array(adminUserSchema), meta: adminPageSchema });
const producersSchema = z.object({ data: z.array(adminProducerSchema), meta: adminPageSchema });
const detailSchema = z.object({ data: adminProducerSchema });
const overviewSchema = z.object({ data: adminOverviewSchema });
const producerListPath = '/admin/productores';
const tabs: Record<ApprovalStatus, string> = {
  pending: 'Pendientes', approved: 'Aprobados', rejected: 'Rechazados', suspended: 'Suspendidos',
};
const tones = { pending: 'warning', approved: 'success', rejected: 'danger', suspended: 'warning' } as const;
const actions = {
  approved: { label: 'Aprobar productor', confirm: 'Confirmar aprobación', icon: 'approve', variant: 'primary' },
  rejected: { label: 'Rechazar productor', confirm: 'Confirmar rechazo', icon: 'reject', variant: 'danger-outline' },
  suspended: { label: 'Suspender productor', confirm: 'Confirmar suspensión', icon: 'suspend', variant: 'secondary' },
} as const;
const roles = { client: 'Cliente', producer: 'Productor', admin: 'Administrador' } as const;
const shortDate = new Intl.DateTimeFormat('es-DO', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Santo_Domingo',
});

function ProducerReview({ id, close, updated }: { id: string; close: () => void; updated: () => void }) {
  const { session, refresh } = useAuth();
  const { data, error: loadError, reload } = useRemote(`/admin/producers/${id}`, detailSchema);
  const [saved, setSaved] = useState<z.output<typeof adminProducerSchema>>();
  const [action, setAction] = useState<ProducerStatusInput['status']>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const reasonField = useRef<HTMLTextAreaElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const profile = saved && (!data || saved.version >= data.data.version) ? saved : data?.data;
  const { data: products } = useRemote(profile ? `/admin/products?producerId=${id}&deleted=false&pageSize=4` : null,
    adminProductListSchema);

  useEffect(() => {
    if (action === 'approved') confirmButton.current?.focus();
    if (action && action !== 'approved') reasonField.current?.focus();
  }, [action]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || !action || busy || !session) return;
    const reason = reasonField.current?.value.trim();
    const input = producerStatusInputSchema.safeParse({ status: action, version: profile.version, ...(reason ? { reason } : {}) });
    setNotice('');
    if (!input.success) {
      setError('Indica un motivo de hasta 1000 caracteres.');
      reasonField.current?.focus();
      return;
    }
    setBusy(true);
    setError('');
    try {
      const response = detailSchema.parse(await apiRequest(`/admin/producers/${id}/status`, input.data, session.meta.csrfToken, 'PATCH'));
      setSaved(response.data);
      setAction(undefined);
      setNotice('Estado actualizado y registrado.');
      updated();
    } catch (failure) {
      setError(failure instanceof ApiError && failure.status === 409
        ? 'El estado cambió. Recarga la ficha antes de volver a confirmar.'
        : 'No pudimos actualizar el estado. Inténtalo de nuevo.');
      void refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={profile ? `Revisar: ${profile.businessName}` : 'Revisar productor'} open guarded
      onDismiss={() => { if (!busy) close(); }} className="admin-review">
      {loadError ? <><p role="alert">{loadError}</p><PixelButton icon="refresh" onClick={reload}>Reintentar</PixelButton></>
        : !profile ? <p role="status">Cargando revisión…</p> : <>
          <StatusChip tone={tones[profile.approvalStatus]}>{producerStates[profile.approvalStatus]}</StatusChip>
          <div className="admin-review-cover" aria-hidden="true"><div className="farm-valley" /></div>
          <div className="admin-review-profile">
            <div className="admin-avatar admin-avatar-large">
              <CatalogPhoto path={profile.photo?.url} alt="Foto de perfil del productor"
                fallback={<span aria-hidden="true">{initials(profile.businessName)}</span>} />
            </div>
            <div><strong>{profile.businessName}</strong><p>{profile.location}</p><p>Representante: {profile.representative}</p></div>
          </div>
          <dl className="admin-review-data">
            <div><dt>Descripción</dt><dd>{profile.description || 'Sin descripción'}</dd></div>
            <div><dt>Contacto público</dt><dd>{profile.publicContact || 'Sin contacto público'}</dd></div>
          </dl>
          <div className="admin-review-products">
            {products && (products.data.length ? <ul aria-label="Productos de la finca">
              {products.data.map((item) => <li key={item.id}>{item.name}</li>)}
            </ul> : <p>La finca todavía no tiene productos registrados.</p>)}
            <PixelLink icon="catalog" href={`/admin/productos?productor=${id}`}>Ver productos de este productor</PixelLink>
          </div>
          <div className="admin-review-footer">
            {profile.approvalStatus === 'pending' && !action && <p className="notice">Aprobar publica la ficha de la finca y sus productos preparados que cumplan las reglas de publicación.</p>}
            {notice && <p className="notice" role="status">{notice}</p>}
            {action ? <form key={action} onSubmit={(event) => void submit(event)} aria-busy={busy}>
              {action !== 'approved' ? <div className="field">
                <label htmlFor="producer-review-reason">Motivo para {action === 'rejected' ? 'rechazar' : 'suspender'}</label>
                <textarea ref={reasonField} id="producer-review-reason" aria-required="true"
                  aria-invalid={error ? true : undefined} aria-describedby={error ? 'producer-review-error' : undefined}
                  maxLength={1000} disabled={busy} onChange={() => setError('')} />
              </div> : <p>¿Confirmas la aprobación de {profile.businessName}?</p>}
              {error && <p className="form-error" id="producer-review-error" role="alert">{error}</p>}
              <div className="admin-dialog-actions">
                <PixelButton type="button" icon="previous" variant="secondary" disabled={busy} onClick={() => { setAction(undefined); setError(''); }}>Cancelar</PixelButton>
                <PixelButton ref={confirmButton} type="submit" icon={actions[action].icon} variant={actions[action].variant}
                  className={action === 'suspended' ? 'admin-suspend' : ''} disabled={busy} pixelState={busy ? 'pending' : 'idle'}>
                  {actions[action].confirm}
                </PixelButton>
              </div>
            </form> : <div className="admin-dialog-actions">
              {profile.approvalStatus === 'pending' && <>
                <PixelButton type="button" icon="reject" variant="danger-outline" onClick={() => setAction('rejected')}>{actions.rejected.label}</PixelButton>
                <PixelButton type="button" icon="approve" onClick={() => setAction('approved')}>{actions.approved.label}</PixelButton>
              </>}
              {profile.approvalStatus === 'approved' && <PixelButton type="button" icon="suspend" variant="secondary" className="admin-suspend"
                onClick={() => setAction('suspended')}>{actions.suspended.label}</PixelButton>}
              <PixelButton type="button" icon="refresh" onClick={() => { setSaved(undefined); setNotice(''); reload(); }}>Recargar estado</PixelButton>
            </div>}
          </div>
        </>}
    </Modal>
  );
}

function ProducersList() {
  const url = usePathname();
  const router = useRouter();
  const parsed = uuidSchema.safeParse(url.split('/')[3]);
  const selected = parsed.success ? parsed.data : '';
  const openedBy = useRef('');
  const reviewWasOpen = useRef(false);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<ApprovalStatus>('pending');
  const { data: overview, error: overviewError, reload: reloadOverview } = useRemote('/admin/overview', overviewSchema);
  const { data, error, reload } = useRemote(`/admin/producers?page=${page}&pageSize=10&status=${status}`, producersSchema);
  if (data && page > Math.max(1, data.meta.totalPages)) setPage(Math.max(1, data.meta.totalPages));

  function closeReview() {
    if (openedBy.current === selected) {
      router.back();
    } else {
      router.replace(producerListPath, { scroll: false });
    }
  }

  useEffect(() => {
    if (!selected && reviewWasOpen.current) {
      requestAnimationFrame(() => {
        if (document.activeElement === document.body) document.querySelector<HTMLElement>('.admin-status-tabs [aria-pressed="true"]')?.focus();
      });
    }
    reviewWasOpen.current = Boolean(selected);
  }, [selected]);

  return (
    <>
      <h1 id="admin-producers-title" tabIndex={-1}>Productores</h1>
      <p className="muted">Revisa solicitudes y gestiona la visibilidad de las fincas.</p>
      {overview ? <dl className="producer-kpis admin-kpis">
        <div><dt>Pendientes de aprobación</dt><dd>{overview.data.producers.pending}</dd></div>
        <div><dt>Productores activos</dt><dd>{overview.data.activeProducers}</dd></div>
        <div><dt>Productos ocultos</dt><dd><Link href="/admin/productos?ocultos=true" aria-label={`${overview.data.hiddenProducts} productos ocultos`}>{overview.data.hiddenProducts}</Link></dd></div>
        <div><dt>Usuarios nuevos en 7 días</dt><dd>{overview.data.newUsers}</dd></div>
      </dl> : overviewError && <p role="alert">{overviewError} <PixelButton icon="refresh" onClick={reloadOverview}>Reintentar resumen</PixelButton></p>}
      <div className="admin-status-tabs" role="group" aria-label="Estado de los productores">
        {(Object.keys(tabs) as ApprovalStatus[]).map((key) => <PixelButton key={key} type="button" icon="producers"
          variant={key === status ? 'primary' : 'secondary'} aria-pressed={key === status}
          onClick={() => { setStatus(key); setPage(1); }}>
          {tabs[key]}{overview && <> <span className="admin-tab-count">{overview.data.producers[key]}</span></>}
        </PixelButton>)}
      </div>
      {error ? <p role="alert">{error} <PixelButton icon="refresh" onClick={reload}>Reintentar</PixelButton></p>
        : !data ? <p role="status">Cargando productores…</p>
        : !data.data.length ? <EmptyState title="Sin resultados"><p>No hay fincas con este estado.</p></EmptyState>
        : <>
          <table className="admin-table" role="table" aria-label="Productores registrados">
            <thead role="rowgroup"><tr role="row">
              {['Finca', 'Provincia', 'Representante', 'Estado', 'Acciones'].map((column) => <th scope="col" role="columnheader" key={column}>{column}</th>)}
            </tr></thead>
            <tbody role="rowgroup">{data.data.map((producer) => <tr key={producer.id} role="row">
              <th scope="row" role="rowheader"><div className="admin-item-name">
                <div className="admin-avatar"><CatalogPhoto path={producer.photo?.url} fallback={<span aria-hidden="true">{initials(producer.businessName)}</span>} /></div>
                <strong>{producer.businessName}</strong>
              </div></th>
              <td role="cell" data-label="Provincia">{provinceForLocation(producer.location) ?? producer.location}</td>
              <td role="cell" data-label="Representante">{producer.representative}</td>
              <td role="cell"><StatusChip tone={tones[producer.approvalStatus]}>{producerStates[producer.approvalStatus]}</StatusChip></td>
              <td role="cell"><PixelLink icon="review" variant="secondary" href={`${producerListPath}/${producer.id}`} scroll={false}
                onNavigate={() => { openedBy.current = producer.id; }}>
                Revisar <span className="visually-hidden">{producer.businessName}</span>
              </PixelLink></td>
            </tr>)}</tbody>
          </table>
          <AdminPagination page={page} totalPages={data.meta.totalPages} setPage={setPage} />
        </>}
      {selected && <ProducerReview key={selected} id={selected} close={closeReview}
        updated={() => { reload(); reloadOverview(); }} />}
    </>
  );
}

function UsersList() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');
  const [active, setActive] = useState('');
  const params = new URLSearchParams({ page: String(page), pageSize: '10' });
  if (query) params.set('q', query);
  if (role) params.set('role', role);
  if (active) params.set('active', active);
  const { data, error, reload } = useRemote(`/admin/users?${params}`, usersSchema);

  return (
    <>
      <ScreenLead title="Usuarios" />
      <form className="admin-filters" role="search" aria-label="Filtrar usuarios" onSubmit={(event) => {
        event.preventDefault(); setQuery(search.trim()); setPage(1);
      }}>
        <label className="field" htmlFor="admin-user-search">Nombre o correo
          <input id="admin-user-search" type="search" maxLength={160} value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <PixelButton icon="view" type="submit">Buscar</PixelButton>
        <div className="field"><label htmlFor="admin-user-role">Rol</label>
          <select id="admin-user-role" value={role} onChange={(event) => { setRole(event.target.value); setPage(1); }}>
            <option value="">Todos los roles</option>
            {Object.entries(roles).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
        <div className="field"><label htmlFor="admin-user-active">Estado de la cuenta</label>
          <select id="admin-user-active" value={active} onChange={(event) => { setActive(event.target.value); setPage(1); }}>
            <option value="">Todos</option><option value="true">Activa</option><option value="false">Desactivada</option>
          </select>
        </div>
        {(query || role || active) && <PixelButton icon="refresh" type="button" onClick={() => {
          setSearch(''); setQuery(''); setRole(''); setActive(''); setPage(1);
        }}>Limpiar filtros</PixelButton>}
      </form>
      {error ? <p role="alert">{error} <PixelButton icon="refresh" onClick={reload}>Reintentar</PixelButton></p>
        : !data ? <p role="status">Cargando usuarios…</p>
        : !data.data.length ? <EmptyState title="Sin resultados"><p>Prueba otro nombre, correo o filtro.</p></EmptyState>
        : <>
          <table className="admin-table" role="table" aria-label="Usuarios registrados">
            <thead role="rowgroup"><tr role="row">
              {['Usuario', 'Rol', 'Estado de la cuenta', 'Fecha de alta'].map((column) => <th scope="col" role="columnheader" key={column}>{column}</th>)}
            </tr></thead>
            <tbody role="rowgroup">{data.data.map((user) => <tr key={user.id} role="row">
              <th scope="row" role="rowheader"><div className="admin-item-name">
                <span className="admin-avatar" aria-hidden="true">{initials(user.name)}</span>
                <div><strong>{user.name}</strong><p>{user.email}</p></div>
              </div></th>
              <td role="cell"><StatusChip tone={user.role === 'admin' ? 'info' : user.role === 'producer' ? 'success' : 'neutral'}>{roles[user.role]}</StatusChip></td>
              <td role="cell"><StatusChip tone={user.active ? 'success' : 'neutral'}>{user.active ? 'Activa' : 'Desactivada'}</StatusChip>
                {user.producerStatus && <small>{producerStates[user.producerStatus]}</small>}</td>
              <td role="cell" data-label="Fecha de alta"><time dateTime={user.createdAt}>{shortDate.formatToParts(new Date(user.createdAt))
                .filter((part) => ['day', 'month', 'year'].includes(part.type)).map((part) => part.value.replace('.', '')).join(' ')}</time></td>
            </tr>)}</tbody>
          </table>
          <AdminPagination page={page} totalPages={data.meta.totalPages} setPage={setPage} />
        </>}
    </>
  );
}

export function AdministrationWorkspace({ initialTab = 'users' }: { initialTab?: 'producers' | 'users' }) {
  return <main id="contenido" tabIndex={-1} className="account-main admin-main">
    <WorkspaceAccess role="admin">{initialTab === 'producers' ? <ProducersList /> : <UsersList />}</WorkspaceAccess>
  </main>;
}
