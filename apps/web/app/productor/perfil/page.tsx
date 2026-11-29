'use client';
import { confirmAction } from '../../components/confirm-action';
import { PixelButton, PixelLink } from '../../components/pixel-controls';
import { PixelIcon, type PixelState } from '../../components/pixel-icon';

import Image from 'next/image';
import { useState, type FormEvent, type ChangeEvent } from 'react';
import {
  producerPrivateSchema,
  callsOnlyContactSuffix,
  profileUpdateInputSchema,
  dominicanProvinces,
  normalizePlace,
  provinceForLocation,
  z,
  type ProducerPrivate,
} from '@agroconecta/contracts';
import { apiBase, apiRequest, ApiError, useAuth } from '../../components/auth-provider';
import { WorkspaceAccess, producerStates, useRemote } from '../../components/workspace-access';
import { contactAllowsWhatsApp, dominicanPhone, formatDominicanPhone } from '../../lib/public-phone';
import { useProducerDraft } from '../../components/use-producer-draft';
const responseSchema = z.object({ data: producerPrivateSchema });

function locationFields(location: string) {
  const province = provinceForLocation(location) ?? '';
  const locality = location.split(/[,;]+/).map((part) => part.trim())
    .filter((part) => normalizePlace(part) !== normalizePlace(province)).join(', ');
  return { province, locality };
}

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
  const [draftRevision, setDraftRevision] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [dropLegacyContact, setDropLegacyContact] = useState(false);
  const profile = saved && (!data || saved.version >= data.data.version) ? saved : data?.data;
  const allowed = profile && ['pending', 'approved'].includes(profile.approvalStatus);
  const address = locationFields(profile?.location ?? '');
  const contact = profile?.publicContact ?? '';
  const savedPhone = dominicanPhone(contact);
  const legacyContact = !savedPhone && contact ? contact : '';
  useProducerDraft(dirty, '¿Descartar los cambios del perfil?');
  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setSaveIconState('idle');
    setError('');
    setNotice('');
    if (file.size > 5 * 1024 * 1024) {
      setError('La foto debe ocupar como máximo 5 MB.');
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
      setDirty(true);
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
    const province = String(values.get('province') ?? '');
    const locality = String(values.get('locality') ?? '').trim();
    const phone = String(values.get('phone') ?? '').trim();
    if (phone && !/^8(?:09|29|49)-\d{3}-\d{4}$/.test(phone)) {
      setFields({ phone: 'Escribe un teléfono dominicano de 10 dígitos con 809, 829 o 849.' });
      (form.elements.namedItem('phone') as HTMLElement)?.focus();
      return;
    }
    const offersWhatsApp = values.get('whatsapp') === 'on';
    const publicContact = phone
      ? phone === formatDominicanPhone(savedPhone ?? '') && offersWhatsApp === contactAllowsWhatsApp(contact)
        ? contact : phone + (offersWhatsApp ? ' · WhatsApp' : callsOnlyContactSuffix)
      : dropLegacyContact ? null : legacyContact || null;
    const parsed = profileUpdateInputSchema.safeParse({
      version: profile.version,
      businessName: values.get('businessName'),
      description: values.get('description'),
      location: province === address.province && locality === address.locality
        ? profile.location : [locality, province].filter(Boolean).join(', '),
      publicContact,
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
      const first = Object.keys(errors)[0];
      (form.elements.namedItem(first === 'location' ? 'province' : first) as HTMLElement)?.focus();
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
      setDirty(false);
      setDropLegacyContact(false);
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
    <section className="producer-panel profile-editor">
      <div className="account-heading">
        <h1>Perfil de productor</h1>
        <span className="badge">{producerStates[profile.approvalStatus]}</span>
      </div>
      <p className="notice">Se publica al aprobar. El correo no.</p>
      {!allowed && (
        <p className="notice">Solo consulta.</p>
      )}
      <form
        key={`${profile.version}:${draftRevision}`}
        onSubmit={save}
        onChange={(event) => {
          setDirty(true);
          setSaveIconState('idle');
          const target: EventTarget = event.target;
          if (target instanceof HTMLInputElement && target.name === 'phone' &&
            (!target.value || /^8(?:09|29|49)-\d{3}-\d{4}$/.test(target.value))) {
            setFields((current) => {
              const next = { ...current };
              delete next.phone;
              return next;
            });
          }
        }}
        noValidate
        aria-busy={busy}
      >
        <fieldset disabled={busy || !allowed} className="profile-fields">
          <div className="profile-layout">
            <div className="field profile-photo-col">
              <label htmlFor="photo" className="pixel-file-label">
                <PixelIcon name="upload" state={uploadIconState} />
                Foto del perfil (opcional)
              </label>
              <p id="photo-help">JPG, PNG o WebP. Hasta 5 MB.</p>
              {photoUrl ? (
                <Image
                  className="profile-photo"
                  src={`${apiBase}${photoUrl}`}
                  width={160}
                  height={160}
                  unoptimized
                  alt="Foto del perfil del productor"
                />
              ) : <span className="producer-profile-placeholder" aria-hidden="true">{profile.businessName.trim().slice(0, 2).toLocaleUpperCase('es-DO')}</span>}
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
                  onClick={() => { setPhoto(null); setDirty(true); }}
                >
                  Quitar foto al guardar
                </PixelButton>
              )}
            </div>
            <div>
              {(['businessName', 'description'] as const).map((name) => (
                <div className="field" key={name}>
                  <label htmlFor={name}>
                    {
                      {
                        businessName: 'Negocio o finca',
                        description: 'Descripción',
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
                      maxLength={160}
                      required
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
              <div className="producer-location-fields">
                <div className="field">
                  <label htmlFor="profile-province">Provincia</label>
                  <select id="profile-province" name="province" defaultValue={address.province} aria-invalid={!!fields.location}
                    aria-describedby={fields.location ? 'location-error' : undefined}>
                    <option value="">Selecciona una provincia</option>
                    {dominicanProvinces.map((province) => <option key={province}>{province}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="profile-locality">Municipio o sector (opcional)</label>
                  <input id="profile-locality" name="locality" defaultValue={address.locality} maxLength={160} />
                </div>
              </div>
              {fields.location && <p id="location-error" className="field-error">Revisa la ubicación de tu finca.</p>}
              <label className="field">Teléfono público (opcional)
                <input name="phone" type="tel" autoComplete="tel-national" inputMode="tel"
                  placeholder="809-555-0123" defaultValue={formatDominicanPhone(savedPhone ?? '')}
                  aria-invalid={!!fields.phone} aria-describedby={fields.phone ? 'phone-error' : undefined}
                  onChange={(event) => { event.currentTarget.value = formatDominicanPhone(event.currentTarget.value); }} />
              </label>
              {fields.phone && <p id="phone-error" className="field-error" role="alert">{fields.phone}</p>}
              <label className="producer-whatsapp">
                <input name="whatsapp" type="checkbox" defaultChecked={!!savedPhone && contactAllowsWhatsApp(contact)} />
                Tiene WhatsApp
              </label>
              {legacyContact && !dropLegacyContact && <div className="notice">
                <p>Contacto actual: {legacyContact}</p>
                <PixelButton type="button" icon="remove-product" variant="danger-outline"
                  onClick={() => { setDropLegacyContact(true); setDirty(true); }}>Quitar contacto actual</PixelButton>
              </div>}
            </div>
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
        {allowed && <div className="producer-actions">
          <PixelButton
            icon="save"
            className="form-submit"
            pixelState={saveIconState}
            disabled={busy}
            type="submit"
          >
            Guardar perfil
          </PixelButton>
        </div>}
      </form>
      <div className="workspace-actions">
        <PixelButton
          icon="refresh"
          className="secondary"
          disabled={busy}
          onClick={async () => {
            if (!dirty || await confirmAction('Recargar descartará los cambios sin guardar. ¿Continuar?', 'Descartar y recargar')) {
              setSaved(null);
              setPhoto(undefined);
              setError('');
              setNotice('');
              setSaveIconState('idle');
              setUploadIconState('idle');
              setFields({});
              setDirty(false);
              setDropLegacyContact(false);
              setDraftRevision((current) => current + 1);
              reload();
            }
          }}
        >
          Recargar datos
        </PixelButton>
        <PixelLink icon="previous" href="/productor">Volver al panel</PixelLink>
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
