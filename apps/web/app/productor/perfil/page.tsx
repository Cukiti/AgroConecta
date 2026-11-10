'use client';
import { PixelButton, PixelLink } from '../../components/pixel-controls';
import { PixelIcon, type PixelState } from '../../components/pixel-icon';

import Image from 'next/image';
import { useState, type FormEvent, type ChangeEvent } from 'react';
import {
  producerPrivateSchema,
  profileUpdateInputSchema,
  z,
  type ProducerPrivate,
} from '@agroconecta/contracts';
import { apiBase, apiRequest, ApiError, useAuth } from '../../components/auth-provider';
import { WorkspaceAccess, producerStates, useRemote } from '../../components/workspace-access';
const responseSchema = z.object({ data: producerPrivateSchema });

function ProfileEditor() {
  const { session, refresh } = useAuth();
  const { data, error: loadError, reload } = useRemote('/producer/profile', responseSchema);
  const [saved, setSaved] = useState<ProducerPrivate | null>(null);
  const [photo, setPhoto] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [saveIconState, setSaveIconState] = useState<PixelState>('idle');
  const [uploadIconState, setUploadIconState] = useState<PixelState>('idle');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const profile = saved && (!data || saved.version >= data.data.version) ? saved : data?.data;
  const allowed = profile && ['pending', 'approved'].includes(profile.approvalStatus);
  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setSaveIconState('idle');
    setError('');
    setNotice('');
    if (file.size > 5 * 1024 * 1024) {
      setError('La foto debe ocupar como máximo 5 MiB.');
      return;
    }
    setBusy(true);
    setUploadIconState('pending');
    try {
      const form = new FormData();
      form.set('purpose', 'profile');
      form.set('file', file);
      const response = await fetch(`${apiBase}/api/v1/producer/media`, {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: { 'X-CSRF-Token': session!.meta.csrfToken },
        body: form,
      });
      const result = await response.json();
      if (!response.ok) throw new ApiError(response.status, result.error?.code ?? 'INTERNAL_ERROR');
      setPhoto(z.object({ data: z.object({ id: z.uuid() }) }).parse(result).data.id);
      setNotice('Foto cargada de forma privada. Guarda el perfil para asociarla.');
      setUploadIconState('success');
    } catch (failure) {
      setUploadIconState('error');
      setError(
        failure instanceof ApiError && failure.status === 415
          ? 'Usa una imagen JPG, PNG o WebP válida, sin animación y de hasta 20 megapíxeles.'
          : 'No pudimos cargar la foto. La anterior se conserva. Comprueba tu sesión y vuelve a intentarlo.',
      );
    } finally {
      setBusy(false);
      event.target.value = '';
    }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !profile) return;
    setSaveIconState('idle');
    const form = event.currentTarget;
    const values = new FormData(form);
    const parsed = profileUpdateInputSchema.safeParse({
      version: profile.version,
      businessName: values.get('businessName'),
      description: values.get('description'),
      location: values.get('location'),
      publicContact: values.get('publicContact') || null,
      ...(photo !== undefined ? { photoAssetId: photo } : {}),
    });
    setError('');
    setNotice('');
    setFields({});
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues)
        errors[String(issue.path[0])] = 'Revisa este campo y su longitud máxima.';
      setFields(errors);
      setError('Revisa los campos señalados.');
      (form.elements.namedItem(Object.keys(errors)[0]) as HTMLElement)?.focus();
      return;
    }
    setBusy(true);
    setSaveIconState('pending');
    try {
      const result = responseSchema.parse(
        await apiRequest('/producer/profile', parsed.data, session!.meta.csrfToken, 'PATCH'),
      );
      setSaved(result.data);
      setPhoto(undefined);
      setNotice('Perfil guardado correctamente.');
      setSaveIconState('success');
      void refresh();
    } catch (failure) {
      setSaveIconState('error');
      setError(
        failure instanceof ApiError && failure.status === 409
          ? 'El perfil cambió en otra ventana o por moderación. Tus campos se conservan. Recarga los datos antes de volver a guardar.'
          : 'No se guardaron los cambios. Comprueba la sesión o el estado del productor y vuelve a intentarlo.',
      );
    } finally {
      setBusy(false);
    }
  }
  if (loadError)
    return (
      <section className="account-card">
        <p role="alert">{loadError}</p>
        <PixelButton icon="refresh" onClick={reload}>
          Reintentar
        </PixelButton>
      </section>
    );
  if (!profile) return <p role="status">Cargando perfil…</p>;
  const photoUrl = photo === null ? null : photo ? `/api/v1/media/${photo}` : profile.photo?.url;
  return (
    <section className="account-card profile-editor">
      <div className="account-heading">
        <h1>Perfil de productor</h1>
        <p>
          Este texto y la foto son lo que verá un cliente cuando tu cuenta esté aprobada. El correo
          de acceso no se publica.
        </p>
        <span className="badge">{producerStates[profile.approvalStatus]}</span>
      </div>
      <p className="notice">
        El nombre del negocio, descripción, ubicación, contacto y foto serán públicos al aprobarse
        tu perfil. El correo de acceso no se publica como contacto.
      </p>
      {!allowed && (
        <p className="notice">
          Tu perfil está disponible en modo de consulta por su estado actual.
        </p>
      )}
      <form
        key={profile.version}
        onSubmit={save}
        onChange={() => setSaveIconState('idle')}
        noValidate
        aria-busy={busy}
      >
        <fieldset disabled={busy || !allowed} className="profile-fields">
          {(['businessName', 'description', 'location', 'publicContact'] as const).map((name) => (
            <div className="field" key={name}>
              <label htmlFor={name}>
                {
                  {
                    businessName: 'Negocio o finca',
                    description: 'Descripción',
                    location: 'Ubicación',
                    publicContact: 'Contacto público (opcional)',
                  }[name]
                }
              </label>
              {name === 'description' ? (
                <textarea
                  id={name}
                  name={name}
                  defaultValue={profile[name] ?? ''}
                  maxLength={3000}
                  aria-invalid={!!fields[name]}
                  aria-describedby={fields[name] ? `${name}-error` : undefined}
                />
              ) : (
                <input
                  id={name}
                  name={name}
                  defaultValue={profile[name] ?? ''}
                  maxLength={name === 'businessName' ? 160 : 200}
                  required={name !== 'publicContact'}
                  aria-invalid={!!fields[name]}
                  aria-describedby={fields[name] ? `${name}-error` : undefined}
                />
              )}
              {fields[name] && (
                <p className="field-error" id={`${name}-error`}>
                  {fields[name]}
                </p>
              )}
            </div>
          ))}
          <div className="field">
            <label htmlFor="photo" className="pixel-file-label">
              <PixelIcon name="upload" state={uploadIconState} />
              Foto del perfil (opcional)
            </label>
            <p id="photo-help">JPG, PNG o WebP, hasta 5 MiB y 20 megapíxeles; sin animación.</p>
            {photoUrl && (
              <Image
                className="profile-photo"
                src={`${apiBase}${photoUrl}`}
                width={160}
                height={160}
                unoptimized
                alt="Foto del perfil del productor"
              />
            )}
            <input
              id="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-describedby="photo-help"
              onChange={(event) => void upload(event)}
            />
            {photoUrl && (
              <PixelButton
                icon="remove-image"
                type="button"
                className="secondary"
                onClick={() => setPhoto(null)}
              >
                Quitar foto al guardar
              </PixelButton>
            )}
          </div>
        </fieldset>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        {allowed && (
          <PixelButton
            icon="save"
            className="screen-save"
            pixelState={saveIconState}
            disabled={busy}
            type="submit"
          >
            {busy ? 'Procesando…' : 'Guardar perfil'}
          </PixelButton>
        )}
      </form>
      <div className="workspace-actions">
        <PixelButton
          icon="refresh"
          className="secondary"
          disabled={busy}
          onClick={() => {
            if (window.confirm('Recargar descartará los cambios sin guardar. ¿Continuar?')) {
              setSaved(null);
              setPhoto(undefined);
              setError('');
              setNotice('');
              setSaveIconState('idle');
              setUploadIconState('idle');
              reload();
            }
          }}
        >
          Recargar datos
        </PixelButton>
        <PixelLink icon="previous" href="/cuenta">
          Volver a mi cuenta
        </PixelLink>
      </div>
    </section>
  );
}
export default function ProfilePage() {
  return (
    <main id="contenido" tabIndex={-1} className="account-main">
      <WorkspaceAccess role="producer">
        <ProfileEditor />
      </WorkspaceAccess>
    </main>
  );
}
