'use client';

import { provinceForLocation, type ProductSummary } from '@agroconecta/contracts';
import Link from 'next/link';
import { CatalogPhoto } from './catalog-photo';
import { ProductActions } from './catalog-actions';
import { formatMoney, pluralize } from './format';
import { PixelButton } from './pixel-controls';
import { PixelIcon } from './pixel-icon';
import type { PixelName } from './pixel-assets';
import { StatusChip } from './ui';
import { VerifiedProducer } from './verified-producer';

const categoryIcons: Record<string, PixelName> = {
  frutas: 'brand-tree',
  vegetales: 'producers',
  granos: 'catalog',
  tuberculos: 'add-product',
};

export function categoryIcon(code: string) {
  return categoryIcons[code] ?? 'catalog';
}

export function presentationText(product: ProductSummary) {
  const name = product.presentation
    ? { unidad: 'Unidad', docena: 'Docena', caja: 'Caja', saco: 'Saco' }[product.presentation]
    : product.unit.label;
  return product.piecesPerPresentation
    ? `Presentación: ${name} · ${pluralize(product.piecesPerPresentation, 'pieza')}`
    : `Presentación: ${name}`;
}
export function canOrder(product: ProductSummary) {
  return (
    product.availability !== 'sold_out' &&
    !(
      product.minimumQuantity &&
      /^[0-9]+$/.test(product.stock) &&
      BigInt(product.stock) < BigInt(product.minimumQuantity)
    )
  );
}
export function ProductCard({
  product,
  businessName,
  producerLocation,
  returnTo,
  onRemove,
  removing,
}: {
  product: ProductSummary;
  businessName?: string;
  producerLocation?: string;
  returnTo?: string;
  onRemove?: () => void;
  removing?: boolean;
}) {
  const href = `/productos/${product.id}${returnTo && returnTo !== '/productos' ? `?${new URLSearchParams({ volver: returnTo })}` : ''}`;
  const available = canOrder(product);
  const low = available && Number(product.stock) <= Math.max(5, Number(product.minimumQuantity ?? 1));
  const location = producerLocation && (provinceForLocation(producerLocation) ?? producerLocation);
  const priceUnit = product.unit.label.toLocaleLowerCase('es-DO');
  return (
    <article className="public-card product-card" data-product-id={product.id} data-stock={product.stock}>
      <Link href={href} prefetch={false} className="pixel-control catalog-hit">
        <CatalogPhoto path={product.coverImage?.url} cover fallback={
          <span className="photo-placeholder" aria-hidden="true"><PixelIcon name={categoryIcon(product.category.code)} /></span>
        } />
        <h3 className="catalog-title">{product.name}</h3>
        {businessName && <p className="product-card-farm">{businessName} <VerifiedProducer /></p>}
        {location && <p className="product-card-location">{location}</p>}
        <p className="product-card-price"><strong>{formatMoney(product.price)}</strong> <span>/ {priceUnit}</span></p>
        <p className="catalog-blurb">{product.description}</p>
        <p>{presentationText(product)}</p>
        <p className="product-card-status">
          <StatusChip tone={product.availability === 'sold_out' ? 'danger' : low || !available ? 'warning' : 'success'}>
            {product.availability === 'sold_out'
              ? 'Agotado'
              : !available ? 'Mínimo insuficiente' : low ? 'Pocas unidades' : 'Disponible'}
          </StatusChip>
        </p>
      </Link>
      {onRemove ? (
        <PixelButton
          icon="remove-product"
          type="button"
          className="secondary"
          disabled={removing}
          aria-label={`Quitar ${product.name}`}
          onClick={onRemove}
        >
          Quitar
        </PixelButton>
      ) : <ProductActions product={product} available={available} />}
    </article>
  );
}
