'use client';

import type { ProductSummary } from '@agroconecta/contracts';
import Link from 'next/link';
import { CatalogPhoto } from './catalog-photo';
import { formatMoney, pluralize } from './format';
import { PixelButton } from './pixel-controls';
import { PixelIcon } from './pixel-icon';
import type { PixelName } from './pixel-assets';
import { StatusChip } from './ui';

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
  returnTo,
  onRemove,
  removing,
}: {
  product: ProductSummary;
  businessName?: string;
  returnTo?: string;
  onRemove?: () => void;
  removing?: boolean;
}) {
  const href = `/productos/${product.id}${returnTo && returnTo !== '/productos' ? `?${new URLSearchParams({ volver: returnTo })}` : ''}`;
  return (
    <article className="public-card" data-product-id={product.id} data-stock={product.stock}>
      <Link href={href} prefetch={false} className="pixel-control catalog-hit">
        <CatalogPhoto path={product.coverImage?.url} fallback={
          <span className="photo-placeholder" aria-hidden="true"><PixelIcon name={categoryIcon(product.category.code)} /></span>
        } />
        <h3 className="catalog-title">{product.name}</h3>
        <p className="catalog-blurb">{product.description}</p>
        {businessName ? <p>{businessName}</p> : null}
        <p>
          <strong>{formatMoney(product.price)}</strong>
        </p>
        <p>{presentationText(product)}</p>
        <p>
          <StatusChip tone={product.availability === 'sold_out' ? 'danger' : canOrder(product) ? 'success' : 'warning'}>
            {product.availability === 'sold_out'
              ? 'Agotado'
              : canOrder(product)
                ? 'Disponible'
                : 'Mínimo'}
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
      ) : null}
    </article>
  );
}
