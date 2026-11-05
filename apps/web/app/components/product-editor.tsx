'use client';
import { PixelButton, PixelLink } from './pixel-controls';

import Image from 'next/image';
import { useState, type FormEvent, type ChangeEvent } from 'react';
import {
  productPrivateSchema,
  productCreateInputSchema,
  productUpdateInputSchema,
  validateQuantityForScale,
  z,
  type ProductPrivate,
} from '@agroconecta/contracts';
import { apiBase, apiRequest, ApiError, useAuth } from './auth-provider';
import { useRemote } from './workspace-access';
import { PixelIcon, type PixelState } from './pixel-icon';
const categoriesSchema = z.object({
  data: z.array(z.object({ code: z.string(), label: z.string() })),
});
const unitsSchema = z.object({
  data: z.array(
    z.object({
      code: z.string(),
      label: z.string(),
      quantityScale: z.union([z.literal(0), z.literal(3)]),
    }),
  ),
});
const detailSchema = z.object({ data: productPrivateSchema });
export const productStates = {
  public: 'Habilitado para catálogo',
  producer_unavailable: 'Privado por estado del productor',
  hidden: 'Oculto por moderación',
  deleted: 'Dado de baja',
};

export function ProductEditor({ initial }: { initial?: ProductPrivate }) {
  const { session, refresh } = useAuth();
  const categories = useRemote('/categories', categoriesSchema);
  const units = useRemote('/units', unitsSchema);
  const [saved, setSaved] = useState<ProductPrivate | undefined>(initial);
  const [images, setImages] = useState<string[]>(initial?.images.map((image) => image.id) ?? []);
  const [unit, setUnit] = useState(initial?.unit.code ?? '');
  const [category, setCategory] = useState(initial?.category.code ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [reloadKey, setReloadKey] = useState(0);
  const [saveIconState, setSaveIconState] = useState<PixelState>('idle');
  const [uploadIconState, setUploadIconState] = useState<PixelState>('idle');
  const restricted =
    !['pending', 'approved'].includes(session!.data.producerStatus ?? '') || !!saved?.deletedAt;
  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const files = [...(input.files ?? [])];
    if (!files.length) return;
    setSaveIconState('idle');
    setError('');
    setNotice('');
    if (files.length + images.length > 5 || files.some((file) => file.size > 5 * 1024 * 1024)) {
      setError('Usa de una a cinco imágenes, de hasta 5 MiB cada una.');
      input.value = '';
      return;
    }
    setBusy(true);
    setUploadIconState('pending');
    const loaded: string[] = [];
    try {
      for (const file of files) {
        const body = new FormData();
        body.set('purpose', 'product');
        body.set('file', file);
        const response = await fetch(`${apiBase}/api/v1/producer/media`, {
          method: 'POST',
          credentials: 'include',
          cache: 'no-store',
          headers: { 'X-CSRF-Token': session!.meta.csrfToken },
          body,
        });
        const result = await response.json();
        if (!response.ok)
          throw new ApiError(response.status, result.error?.code ?? 'INTERNAL_ERROR');
        loaded.push(z.object({ data: z.object({ id: z.uuid() }) }).parse(result).data.id);
      }
      setNotice('Imágenes cargadas de forma privada. Guarda el producto para asociarlas.');
      setUploadIconState('success');
    } catch (failure) {
      setUploadIconState('error');
      setError(
        failure instanceof ApiError && failure.status === 415
          ? 'Una imagen no es válida. Usa JPG, PNG o WebP sin animación, hasta 20 megapíxeles.'
          : 'No se completó la carga. Las imágenes recibidas y tus campos se conservan; puedes reintentar.',
      );
    } finally {
      setImages((current) => [...current, ...loaded]);
      setBusy(false);
      input.value = '';
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || restricted) return;
    setSaveIconState('idle');
    const form = event.currentTarget;
    const values = new FormData(form);
    const common = {
      name: values.get('name'),
      description: values.get('description'),
      price: values.get('price'),
      stock: values.get('stock'),
      categoryCode: values.get('categoryCode'),
      imageAssetIds: images,
    };
    const parsed = saved
      ? productUpdateInputSchema.safeParse({ ...common, version: saved.version })
      : productCreateInputSchema.safeParse({ ...common, currency: 'DOP', unitCode: unit });
    setError('');
    setNotice('');
    setFields({});
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues)
        errors[String(issue.path[0])] = 'Revisa este valor y sus límites.';
      setFields(errors);
      setError('Revisa los campos. Se requiere al menos una imagen.');
      (form.elements.namedItem(Object.keys(errors)[0]) as HTMLElement)?.focus();
      return;
    }
    const scale =
      saved?.unit.quantityScale ??
      units.data?.data.find((value) => value.code === unit)?.quantityScale;
    try {
      if (scale === undefined) throw new Error();
      validateQuantityForScale(String(values.get('stock')), scale);
    } catch {
      setFields({ stock: 'Esta unidad requiere enteros o un máximo de tres decimales por peso.' });
      setError('Revisa la cantidad disponible.');
      (form.elements.namedItem('stock') as HTMLElement)?.focus();
      return;
    }
    setBusy(true);
    setSaveIconState('pending');
    try {
      const result = detailSchema.parse(
        await apiRequest(
          saved ? `/producer/products/${saved.id}` : '/producer/products',
          parsed.data,
          session!.meta.csrfToken,
          saved ? 'PATCH' : 'POST',
        ),
      );
      setSaved(result.data);
      setSaveIconState('success');
      setImages(result.data.images.map((image) => image.id));
      setNotice(
        result.data.derivedVisibility === 'producer_unavailable'
          ? 'Guardado privado, pendiente de aprobación del productor.'
          : result.data.derivedVisibility === 'hidden'
            ? 'Cambios guardados. El producto continúa oculto por moderación.'
            : 'Producto guardado y habilitado para su catálogo.',
      );
    } catch (failure) {
      setSaveIconState('error');
      setError(
        failure instanceof ApiError && failure.status === 409
          ? 'El producto cambió o fue dado de baja. Tus campos se conservan. Recarga y revisa la versión antes de guardar.'
          : failure instanceof ApiError && failure.status === 404
            ? 'Alguna imagen ya no puede asociarse. Revisa las imágenes o vuelve a cargarlas.'
            : 'No se guardaron los cambios. Revisa los datos, tu sesión y el estado del productor.',
      );
      if (failure instanceof ApiError && failure.fieldErrors)
        setFields(
          Object.fromEntries(
            Object.keys(failure.fieldErrors).map((name) => [name, 'Valor no permitido.']),
          ),
        );
      void refresh();
    } finally {
      setBusy(false);
    }
  }
  const currentCategories = categories.data?.data ?? [];
  const currentUnits = units.data?.data ?? [];
  return (
    <section className="account-card">
      <h1>{saved ? 'Editar producto' : 'Nuevo producto'}</h1>
      {saved && <p className="badge">{productStates[saved.derivedVisibility]}</p>}
      {restricted && (
        <p className="notice">Producto disponible en modo de consulta por su estado actual.</p>
      )}
      <p className="notice">
        Moneda DOP. Precio por unidad elegida, sin conversiones. Los productores pendientes guardan
        productos privados.
      </p>
      {(categories.error || units.error) && (
        <p role="alert" className="form-error">
          No pudimos cargar las opciones.{' '}
          <PixelButton
            icon="refresh"
            onClick={() => {
              categories.reload();
              units.reload();
            }}
          >
            Reintentar
          </PixelButton>
        </p>
      )}
      {categories.data && units.data && (!currentCategories.length || !currentUnits.length) && (
        <p role="status" className="notice">
          No hay opciones activas suficientes. Solicita al operador que prepare el catálogo inicial.
        </p>
      )}
      <form
        key={`${saved?.version ?? 'new'}:${reloadKey}`}
        onSubmit={submit}
        onChange={() => setSaveIconState('idle')}
        noValidate
        aria-busy={busy}
      >
        <fieldset className="profile-fields" disabled={busy || restricted}>
          {(['name', 'description', 'price', 'stock'] as const).map((name) => (
            <div className="field" key={name}>
              <label htmlFor={name}>
                {
                  {
                    name: 'Nombre',
                    description: 'Descripción',
                    price: 'Precio DOP por unidad',
                    stock: 'Cantidad disponible',
                  }[name]
                }
              </label>
              {name === 'description' ? (
                <textarea
                  name={name}
                  id={name}
                  maxLength={5000}
                  defaultValue={saved?.description ?? ''}
                  aria-invalid={!!fields[name]}
                  aria-describedby={fields[name] ? `${name}-error` : undefined}
                />
              ) : (
                <input
                  name={name}
                  id={name}
                  type="text"
                  inputMode={name === 'price' || name === 'stock' ? 'decimal' : undefined}
                  maxLength={name === 'name' ? 160 : 30}
                  defaultValue={saved?.[name] ?? ''}
                  aria-invalid={!!fields[name]}
                  aria-describedby={fields[name] ? `${name}-error` : undefined}
                  required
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
            <label htmlFor="categoryCode">Categoría</label>
            <select
              id="categoryCode"
              name="categoryCode"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              required
              aria-invalid={!!fields.categoryCode}
              aria-describedby={fields.categoryCode ? 'categoryCode-error' : undefined}
            >
              <option value="">Selecciona categoría</option>
              {saved && !currentCategories.some((item) => item.code === saved.category.code) && (
                <option value={saved.category.code}>{saved.category.label} (histórica)</option>
              )}
              {currentCategories.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
            {fields.categoryCode && (
              <p className="field-error" id="categoryCode-error">
                {fields.categoryCode}
              </p>
            )}
          </div>
          <div className="field">
            <label htmlFor="unitCode">Unidad de venta</label>
            {saved ? (
              <p>
                {saved.unit.label} ·{' '}
                {saved.unit.quantityScale === 0 ? 'Cantidades enteras' : 'Hasta tres decimales'}. La
                unidad se conserva al editar.
              </p>
            ) : (
              <select
                id="unitCode"
                name="unitCode"
                value={unit}
                onChange={(event) => setUnit(event.target.value)}
                required
                aria-invalid={!!fields.unitCode}
              >
                <option value="">Selecciona unidad</option>
                {currentUnits.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label} · {item.quantityScale === 0 ? 'enteros' : 'peso decimal'}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="field">
            <label htmlFor="images" className="pixel-file-label">
              <PixelIcon name="upload" state={uploadIconState} />
              Imágenes (una a cinco)
            </label>
            <p id="images-help">
              La primera será portada. JPG, PNG o WebP, hasta 5 MiB y 20 megapíxeles; sin animación.
            </p>
            <input
              id="images"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(event) => void upload(event)}
              aria-describedby="images-help"
            />
            <ol className="product-images">
              {images.map((id, index) => (
                <li key={id}>
                  <Image
                    src={`${apiBase}/api/v1/media/${id}?variant=thumbnail`}
                    width={120}
                    height={100}
                    unoptimized
                    alt={`Imagen ${index + 1}${index === 0 ? ', portada' : ''}`}
                  />
                  <div className="workspace-actions">
                    <PixelButton
                      icon="move-up"
                      type="button"
                      className="secondary"
                      disabled={index === 0}
                      onClick={() =>
                        setImages((current) => {
                          const next = [...current];
                          [next[index - 1], next[index]] = [next[index], next[index - 1]];
                          return next;
                        })
                      }
                    >
                      Subir imagen {index + 1}
                    </PixelButton>
                    <PixelButton
                      icon="remove-image"
                      type="button"
                      className="secondary"
                      onClick={() =>
                        setImages((current) => current.filter((value) => value !== id))
                      }
                    >
                      Quitar imagen {index + 1}
                    </PixelButton>
                  </div>
                </li>
              ))}
            </ol>
            {fields.imageAssetIds && (
              <p className="field-error">Selecciona de una a cinco imágenes válidas.</p>
            )}
          </div>
        </fieldset>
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
        {!restricted && (
          <PixelButton
            icon="save"
            pixelState={saveIconState}
            type="submit"
            disabled={busy || !categories.data || !units.data}
          >
            {busy ? 'Procesando…' : 'Guardar producto'}
          </PixelButton>
        )}
      </form>
      <div className="workspace-actions">
        <PixelLink icon="previous" href="/productor/productos">
          Volver a mis productos
        </PixelLink>
        {saved && (
          <PixelButton
            icon="refresh"
            className="secondary"
            disabled={busy}
            onClick={async () => {
              if (!window.confirm('Se perderán los cambios sin guardar. ¿Recargar?')) return;
              setSaveIconState('idle');
              setUploadIconState('idle');
              setBusy(true);
              try {
                const result = detailSchema.parse(
                  await apiRequest(`/producer/products/${saved.id}`),
                );
                setSaved(result.data);
                setImages(result.data.images.map((image) => image.id));
                setUnit(result.data.unit.code);
                setCategory(result.data.category.code);
                setFields({});
                setError('');
                setNotice('Datos recargados.');
                setReloadKey((value) => value + 1);
              } catch {
                setError('No pudimos recargar. Tus cambios se conservan.');
              } finally {
                setBusy(false);
              }
            }}
          >
            Recargar producto
          </PixelButton>
        )}
      </div>
    </section>
  );
}
