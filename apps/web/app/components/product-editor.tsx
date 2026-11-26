'use client';
import { confirmAction } from './confirm-action';
import { PixelButton, PixelLink } from './pixel-controls';

import Image from 'next/image';
import { useState, type FormEvent, type ChangeEvent } from 'react';
import {
  productPrivateSchema,
  productCreateInputSchema,
  productUpdateInputSchema,
  presentationPlural,
  presentationSchema,
  validateQuantityForScale,
  z,
  type ProductPrivate,
} from '@agroconecta/contracts';
import { apiBase, apiRequest, ApiError, useAuth } from './auth-provider';
import { ScreenLead } from './screen-lead';
import { producerStates, useRemote } from './workspace-access';
import { PixelIcon, type PixelState } from './pixel-icon';
const categoriesSchema = z.object({
  data: z.array(z.object({ code: z.string(), label: z.string() })),
});
const detailSchema = z.object({ data: productPrivateSchema });
const presentationLabels = {
  unidad: 'Unidad',
  docena: 'Docena',
  caja: 'Caja',
  saco: 'Saco',
} as const;
export const productStates = {
  public: 'Habilitado para catálogo',
  producer_unavailable: 'Privado por estado del productor',
  hidden: 'Oculto',
  deleted: 'Dado de baja',
};
type TierDraft = { id: string; minimum: string; price: string };

export function ProductEditor({ initial }: { initial?: ProductPrivate }) {
  const { session, refresh } = useAuth();
  const categories = useRemote('/categories', categoriesSchema);
  const [saved, setSaved] = useState<ProductPrivate | undefined>(initial);
  const [images, setImages] = useState<string[]>(initial?.images.map((image) => image.id) ?? []);
  const [presentation, setPresentation] = useState('');
  const [pieces, setPieces] = useState('');
  const [minimum, setMinimum] = useState(initial?.minimumQuantity ?? (initial?.presentation ? '1' : ''));
  const [tiers, setTiers] = useState<TierDraft[]>(() =>
    (initial?.wholesaleTiers ?? []).map((tier, index) => ({ ...tier, id: String(index) })),
  );
  const [previewName, setPreviewName] = useState(initial?.name ?? '');
  const [previewPrice, setPreviewPrice] = useState(initial?.price ?? '');
  const [previewStock, setPreviewStock] = useState(initial?.stock ?? '');
  const [stockDraft, setStockDraft] = useState(initial?.stock ?? '');
  const [category, setCategory] = useState(initial?.category.code ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [reloadKey, setReloadKey] = useState(0);
  const [saveIconState, setSaveIconState] = useState<PixelState>('idle');
  const [uploadIconState, setUploadIconState] = useState<PixelState>('idle');
  const stockKey = `${saved?.id ?? ''}:${saved?.version ?? ''}:${saved?.stock ?? ''}`;
  const [appliedStock, setAppliedStock] = useState(stockKey);
  if (appliedStock !== stockKey) {
    setAppliedStock(stockKey);
    setStockDraft(saved?.stock ?? '');
    setPreviewStock(saved?.stock ?? '');
  }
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
      setError('Usa de una a cinco imágenes, de hasta 5 MB cada una.');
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
          ? 'Una imagen no es válida. Usa JPG, PNG o WebP sin animación, hasta 20 megapíxeles. Los campos y las fotos que sí se cargaron se conservan.'
          : failure instanceof ApiError && failure.status === 401
            ? 'La sesión venció al cargar la foto. Vuelve a iniciar sesión. Los campos y las fotos que sí se cargaron se conservan en esta página.'
            : failure instanceof ApiError && failure.status === 403
              ? 'Tu estado no permite cargar fotos de mercancía. Los campos escritos se conservan.'
              : 'No se pudo cargar la foto. Elige el archivo otra vez. Los campos y las fotos que sí se cargaron se conservan.',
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
      wholesaleTiers: (saved?.presentation || presentation)
        ? tiers.map(({ minimum, price }) => ({ minimum, price }))
        : undefined,
    };
    const parsed = saved
      ? productUpdateInputSchema.safeParse({
          ...common,
          version: saved.version,
          minimumQuantity: saved.presentation ? minimum : undefined,
        })
      : productCreateInputSchema.safeParse({
          ...common,
          currency: 'DOP',
          presentation,
          piecesPerPresentation: pieces || undefined,
          minimumQuantity: minimum || undefined,
          unitCode: presentation || undefined,
        });
    setError('');
    setNotice('');
    setFields({});
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues)
        errors[String(issue.path[0])] = 'Revisa este valor y sus límites.';
      setFields(errors);
      const onlyPhoto = parsed.error.issues.every((issue) => issue.path[0] === 'imageAssetIds');
      const missingPhoto = parsed.error.issues.some((issue) => issue.path[0] === 'imageAssetIds');
      setError(
        onlyPhoto
          ? 'Hace falta al menos una foto cargada antes de guardar. El resto del formulario se conserva.'
          : missingPhoto
            ? 'Revisa los campos señalados. Hace falta al menos una foto cargada. Las fotos que sí se cargaron se conservan.'
            : 'Revisa los campos señalados. Las fotos ya cargadas se conservan.',
      );
      (form.elements.namedItem(Object.keys(errors)[0]) as HTMLElement)?.focus();
      return;
    }
    const scale = saved?.unit.quantityScale ?? (presentation ? 0 : undefined);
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
            ? result.data.hiddenReason
              ? 'Cambios guardados. El producto continúa oculto por moderación.'
              : 'Cambios guardados. Puedes volver a mostrar el producto desde Mis productos.'
            : 'Producto guardado y habilitado para su catálogo.',
      );
    } catch (failure) {
      setSaveIconState('error');
      setError(
        failure instanceof ApiError && failure.status === 401
          ? 'La sesión venció. Vuelve a iniciar sesión. Los campos y las fotos ya cargadas se conservan en esta página.'
          : failure instanceof ApiError && failure.status === 403
            ? 'Tu estado o tu permiso no permiten guardar esta mercancía. Los campos y las fotos ya cargadas se conservan.'
            : failure instanceof ApiError && failure.status === 409
              ? 'El producto cambió o fue dado de baja. Tus campos se conservan. Recarga y revisa la versión antes de guardar.'
              : failure instanceof ApiError && failure.status === 404
                ? 'Alguna imagen ya no puede asociarse. Revisa las imágenes o vuelve a cargarlas. El resto del formulario se conserva.'
                : failure instanceof ApiError && (failure.status === 422 || failure.fieldErrors)
                  ? 'Hay un dato que no cumple las reglas. Revisa el campo señalado. Las fotos ya cargadas se conservan.'
                  : 'No se guardaron los cambios. Revisa los datos, tu sesión y el estado del productor. Los campos y las fotos ya cargadas se conservan.',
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
  const stockScale: 0 | 3 = saved ? (saved.presentation ? 0 : saved.unit.quantityScale) : 0;
  function changeStock(direction: 1 | -1) {
    const trimmed = stockDraft.trim() || '0';
    const match = /^(\d+)(?:\.(\d{1,3}))?$/.exec(trimmed);
    let next = direction > 0 ? '1' : '0';
    if (match) {
      const milli =
        Number(match[1]) * 1000 +
        Number((match[2] ?? '').padEnd(3, '0')) +
        direction * 1000;
      const bounded = Math.max(0, milli);
      const whole = Math.floor(bounded / 1000);
      const fraction = bounded % 1000;
      next =
        stockScale === 0 || fraction === 0
          ? String(whole)
          : `${whole}.${String(fraction).padStart(3, '0').replace(/0+$/, '')}`;
    }
    setStockDraft(next);
    setPreviewStock(next);
  }
  const status = session?.data.producerStatus;
  const blockedStatus = status === 'rejected' || status === 'suspended';
  const selectedPresentation = presentationSchema.safeParse(saved?.presentation ?? presentation);
  return (
    <section className="account-card">
      <ScreenLead
        title={saved ? 'Editar producto' : 'Nuevo producto'}
        lead="Presentación, precio y stock."
      />
      {saved && <p className="badge">{saved.hiddenReason ? 'Oculto por moderación' : productStates[saved.derivedVisibility]}</p>}
      {restricted && saved?.deletedAt && (
        <p className="notice">Este producto está dado de baja. Puedes consultarlo, no editarlo.</p>
      )}
      {blockedStatus && (
        <p className="notice" role="status">
          El estado de tu cuenta es {producerStates[status]}. No puedes añadir ni editar mercancía.
          Si llegaste aquí directamente, solo puedes consultar.
        </p>
      )}
      {!saved && status === 'pending' && (
        <p className="notice">
          Hace falta al menos una foto antes de guardar. Este producto quedará privado: lo verás en
          tu inventario y pasará al catálogo cuando aprueben tu cuenta.
        </p>
      )}
      {!saved && status === 'approved' && (
        <p className="notice">
          Hace falta al menos una foto antes de guardar. Al guardar, un producto elegible se muestra
          en el catálogo público.
        </p>
      )}
      <p className="notice">Escribe el precio en pesos dominicanos (RD$) por unidad, caja, docena o saco, según lo que vendas.</p>
      {categories.error && (
        <p role="alert" className="form-error">
          No pudimos cargar las categorías. Pulsa reintentar para poder elegir una.{' '}
          <PixelButton icon="refresh" onClick={() => categories.reload()}>
            Reintentar categorías
          </PixelButton>
        </p>
      )}
      {categories.data && !currentCategories.length && (
        <p role="status" className="notice">
          No hay opciones activas suficientes. Solicita al operador que prepare el catálogo inicial.
        </p>
      )}
      <form
        key={`${saved?.version ?? 'new'}:${reloadKey}`}
        onSubmit={submit}
        onChange={(event) => {
          setSaveIconState('idle');
          const data = new FormData(event.currentTarget);
          setPreviewName(String(data.get('name') ?? ''));
          setPreviewPrice(String(data.get('price') ?? ''));
          setPreviewStock(String(data.get('stock') ?? ''));
        }}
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
                    price:
                      !saved || saved.presentation
                        ? 'Precio RD$ por presentación'
                        : 'Precio RD$ por unidad',
                    stock: 'Cantidad disponible',
                  }[name]
                }
              </label>
              {name === 'stock' ? (
                <div className="quantity-step">
                  <PixelButton
                    icon="previous"
                    type="button"
                    className="secondary"
                    aria-label="Restar"
                    disabled={busy || restricted || stockDraft.trim() === '0'}
                    onClick={() => changeStock(-1)}
                  >
                    −
                  </PixelButton>
                  <input
                    name="stock"
                    id="stock"
                    type="text"
                    inputMode={stockScale === 0 ? 'numeric' : 'decimal'}
                    maxLength={30}
                    value={stockDraft}
                    onChange={(event) => {
                      setStockDraft(event.target.value);
                      setPreviewStock(event.target.value);
                    }}
                    aria-invalid={!!fields.stock}
                    aria-describedby={fields.stock ? 'stock-error' : undefined}
                    required
                  />
                  <PixelButton
                    icon="next"
                    type="button"
                    className="secondary"
                    aria-label="Sumar"
                    disabled={busy || restricted}
                    onClick={() => changeStock(1)}
                  >
                    +
                  </PixelButton>
                </div>
              ) : name === 'description' ? (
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
                  inputMode={name === 'price' ? 'decimal' : undefined}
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
            <label htmlFor="presentation">Presentación</label>
            {saved ? (
              <p>
                {saved.presentation
                  ? `${presentationLabels[saved.presentation]}${
                      saved.piecesPerPresentation ? ` · ${saved.piecesPerPresentation} piezas` : ''
                    }`
                  : saved.unit.label}{' '}
                · {saved.unit.quantityScale === 0 ? 'Cantidades enteras' : 'Hasta tres decimales'}.
                La unidad ya guardada se conserva al editar.
              </p>
            ) : (
              <select
                id="presentation"
                name="presentation"
                value={presentation}
                onChange={(event) => {
                  const value = event.target.value;
                  setPresentation(value);
                  setPieces(value === 'unidad' ? '1' : value === 'docena' ? '12' : '');
                }}
                required
                aria-invalid={!!fields.presentation}
              >
                <option value="">Selecciona presentación</option>
                <option value="unidad">Unidad · 1 pieza</option>
                <option value="docena">Docena · 12 piezas</option>
                <option value="caja">Caja</option>
                <option value="saco">Saco</option>
              </select>
            )}
            {fields.presentation && (
              <p className="field-error" id="presentation-error">
                {fields.presentation}
              </p>
            )}
          </div>
          {!saved && (presentation === 'caja' || presentation === 'saco') && (
            <div className="field">
              <label htmlFor="piecesPerPresentation">Piezas dentro</label>
              <input
                id="piecesPerPresentation"
                name="piecesPerPresentation"
                type="text"
                inputMode="numeric"
                value={pieces}
                onChange={(event) => setPieces(event.target.value)}
                maxLength={11}
                required
                aria-invalid={!!fields.piecesPerPresentation}
              />
              {fields.piecesPerPresentation && (
                <p className="field-error">{fields.piecesPerPresentation}</p>
              )}
            </div>
          )}
          {!saved && (presentation === 'unidad' || presentation === 'docena') && (
            <p>
              {presentation === 'unidad'
                ? '1 pieza. No se pregunta.'
                : '12 piezas. Se muestra y no se edita.'}
            </p>
          )}
          {(!saved || saved.presentation) && (
            <div className="field">
              <label htmlFor="minimumQuantity">Mínimo para pedir</label>
              <input
                id="minimumQuantity"
                name="minimumQuantity"
                type="text"
                inputMode="numeric"
                value={minimum}
                onChange={(event) => setMinimum(event.target.value)}
                maxLength={11}
                required
                aria-invalid={!!fields.minimumQuantity}
                aria-describedby="minimum-help"
              />
              <small id="minimum-help">
                {selectedPresentation.success && `Escribe el mínimo en ${presentationPlural(selectedPresentation.data)}. `}
                Si el inventario queda por debajo del mínimo, el producto seguirá visible y no se podrá pedir.
              </small>
              {fields.minimumQuantity && <p className="field-error">{fields.minimumQuantity}</p>}
            </div>
          )}
          {(saved?.presentation || presentation) && (
            <fieldset className="field">
              <legend>Precios por volumen</legend>
              <small>Define cantidades crecientes y un precio menor por presentación en cada tramo.</small>
              {tiers.map((tier, index) => (
                <div key={tier.id} className="workspace-actions">
                  <div className="field">
                    <label htmlFor={`tier-minimum-${tier.id}`}>Desde (tramo {index + 1})</label>
                    <input id={`tier-minimum-${tier.id}`} name="wholesaleTiers" inputMode="numeric" maxLength={11} required value={tier.minimum}
                      onChange={(event) => setTiers((items) => items.map((item) => item.id === tier.id
                        ? { ...item, minimum: event.target.value } : item))} />
                  </div>
                  <div className="field">
                    <label htmlFor={`tier-price-${tier.id}`}>Precio por presentación (RD$)</label>
                    <input id={`tier-price-${tier.id}`} inputMode="decimal" maxLength={13} required value={tier.price}
                      onChange={(event) => setTiers((items) => items.map((item) => item.id === tier.id
                        ? { ...item, price: event.target.value } : item))} />
                  </div>
                  <PixelButton type="button" icon="remove-product" className="secondary"
                    onClick={() => setTiers((items) => items.filter((item) => item.id !== tier.id))}>
                    Quitar tramo
                  </PixelButton>
                </div>
              ))}
              <PixelButton type="button" icon="next" className="secondary" disabled={tiers.length >= 10}
                onClick={() => setTiers((items) => [...items, { id: crypto.randomUUID(), minimum: '', price: '' }])}>
                Añadir tramo
              </PixelButton>
              {fields.wholesaleTiers && <p className="field-error">Revisa los mínimos y los precios de los tramos.</p>}
            </fieldset>
          )}
          <div className="field">
            <label htmlFor="images" className="pixel-file-label">
              <PixelIcon name="upload" state={uploadIconState} />
              Imágenes (una a cinco)
            </label>
            <p id="images-help">
              La primera será portada. JPG, PNG o WebP, hasta 5 MB y 20 megapíxeles; sin animación.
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
        {!saved && (
          <article className="public-card" aria-label="Vista previa del producto">
            <h2>Así se verá en el mercado</h2>
            <p>{previewName || 'Nombre del producto'}</p>
            <p>
              <strong>RD$ {previewPrice || '—'}</strong>
            </p>
            <p>
              Presentación:{' '}
              {presentation
                ? `${presentationLabels[presentation as keyof typeof presentationLabels]}${
                    pieces ? ` · ${pieces} piezas` : ''
                  }`
                : '—'}
            </p>
            <p>
              {!previewStock || !minimum
                ? 'Escribe cuántos tienes disponibles y el mínimo que se puede pedir.'
                : !/^(0|[1-9][0-9]*)$/.test(previewStock) || !/^[1-9][0-9]*$/.test(minimum)
                  ? 'Usa cantidades enteras para las existencias y el pedido mínimo.'
                  : BigInt(previewStock) === BigInt(0)
                    ? 'Agotado. No se puede pedir'
                    : BigInt(previewStock) < BigInt(minimum)
                      ? 'No alcanza el mínimo. No se puede pedir'
                      : 'Se puede pedir'}
            </p>
            <p>
              {status === 'pending'
                ? 'Quedará privado hasta que aprueben tu cuenta.'
                : status === 'approved'
                  ? 'Quedará público en el catálogo.'
                  : 'Al guardar se indicará si queda privado o público.'}
            </p>
          </article>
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
        {!restricted && (
          <PixelButton
            icon="save"
            pixelState={saveIconState}
            className="screen-save"
            type="submit"
            disabled={busy || !categories.data}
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
              if (!(await confirmAction('Se perderán los cambios sin guardar. ¿Recargar?'))) return;
              setSaveIconState('idle');
              setUploadIconState('idle');
              setBusy(true);
              try {
                const result = detailSchema.parse(
                  await apiRequest(`/producer/products/${saved.id}`),
                );
                setSaved(result.data);
                setImages(result.data.images.map((image) => image.id));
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
