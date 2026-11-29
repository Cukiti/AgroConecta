'use client';

import { useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import type { ProductPublic } from '@agroconecta/contracts';
import { CatalogPhoto } from './catalog-photo';
import { PixelButton } from './pixel-controls';
import { PixelIcon } from './pixel-icon';
import { categoryIcon } from './product-card';
import { Modal } from './ui';

export function ProductGallery({ product }: { product: ProductPublic }) {
  const [selected, setSelected] = useState(0);
  const [open, setOpen] = useState(false);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const swipeAt = useRef(0);
  const { images } = product;
  const index = Math.min(selected, images.length - 1);
  const photo = images[index];
  const position = `Foto ${index + 1} de ${images.length}`;
  const fallback = (
    <span className="photo-placeholder">
      <PixelIcon name={categoryIcon(product.category.code)} />
      <span>Foto no disponible</span>
    </span>
  );
  const move = (delta: number) => setSelected((current) =>
    (Math.min(current, images.length - 1) + delta + images.length) % images.length,
  );

  function moveWithKey(event: KeyboardEvent) {
    if (images.length < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    move(event.key === 'ArrowRight' ? 1 : -1);
  }

  function start(event: TouchEvent) {
    const point = event.touches[0];
    origin.current = event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
  }

  function finish(event: TouchEvent) {
    const start = origin.current;
    origin.current = null;
    const point = event.changedTouches[0];
    if (!start || !point || images.length < 2) return;
    const dx = point.clientX - start.x;
    const dy = point.clientY - start.y;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    swipeAt.current = Date.now();
    move(dx < 0 ? 1 : -1);
  }

  return (
    <section className="detail-gallery" aria-label="Fotos del producto" onKeyDown={moveWithKey}>
      <div className="detail-main-photo">
        <button type="button" className="detail-photo-button" aria-label={`Ampliar foto ${index + 1}`}
          onTouchStart={start} onTouchEnd={finish} onTouchCancel={() => { origin.current = null; }}
          onClick={(event) => { if (!event.detail || Date.now() - swipeAt.current > 450) setOpen(true); }}>
          <CatalogPhoto key={photo?.id} path={photo?.url} cover initialVariant="full"
            alt={`${product.name}, imagen ${index + 1}`} fallback={fallback} sizes="(max-width: 920px) 100vw, 52vw" eager />
          <span className="detail-zoom"><PixelIcon name="review" /> Ampliar</span>
        </button>
        {images.length > 1 && <div className="detail-gallery-arrows">
          <PixelButton type="button" icon="previous" variant="secondary" aria-label="Foto anterior" onClick={() => move(-1)} />
          <PixelButton type="button" icon="next" variant="secondary" aria-label="Foto siguiente" onClick={() => move(1)} />
        </div>}
      </div>
      {images.length > 1 && (
        <>
          <p role="status" className="detail-gallery-position">{position}</p>
          <ul className="detail-thumbnails" aria-label="Miniaturas">
            {images.map((image, i) => (
              <li key={image.id}>
                <button type="button" aria-label={`Ver foto ${i + 1}`} aria-pressed={index === i}
                  onClick={() => setSelected(i)}>
                  <CatalogPhoto path={image.url} fallback={fallback} cover sizes="52px" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <Modal title={`Fotos de ${product.name}`} open={open} onDismiss={() => setOpen(false)}
        className="detail-lightbox" onKeyDown={(event) => {
          moveWithKey(event);
          event.stopPropagation();
        }}>
        {open && (
          <>
            <div className="detail-lightbox-photo" onTouchStart={start} onTouchEnd={finish}>
              <CatalogPhoto key={photo?.id} path={photo?.url} initialVariant="full"
                alt={`${product.name}, imagen ${index + 1}`} fallback={fallback} sizes="(max-width: 980px) 100vw, 920px" eager />
            </div>
            <div className="detail-lightbox-nav">
              {images.length > 1 && <PixelButton icon="previous" variant="secondary" aria-label="Foto anterior" onClick={() => move(-1)} />}
              <p role="status">{position}</p>
              {images.length > 1 && <PixelButton icon="next" variant="secondary" aria-label="Foto siguiente" onClick={() => move(1)} />}
            </div>
          </>
        )}
      </Modal>
    </section>
  );
}
