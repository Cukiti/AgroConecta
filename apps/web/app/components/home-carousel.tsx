'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { PixelButton } from './pixel-controls';

export function HomeCarousel({
  label, className, items, indicators = false,
}: {
  label: string;
  className: string;
  items: { id: string; content: ReactNode }[];
  indicators?: boolean;
}) {
  const id = useId();
  const track = useRef<HTMLUListElement>(null);
  const [points, setPoints] = useState<number[]>([0]);
  const [selected, setSelected] = useState(0);
  useEffect(() => {
    const list = track.current;
    if (!list) return;
    function update() {
      if (!list) return;
      const max = list.scrollWidth - list.clientWidth;
      const padding = Number.parseFloat(getComputedStyle(list).scrollPaddingInlineStart) || 0;
      const positions = [...new Set([0, ...Array.from(list.children, (item) =>
        Math.max(0, Math.min(max, (item as HTMLLIElement).offsetLeft - padding)),
      ), max])];
      setPoints(positions);
      setSelected(positions.reduce((closest, target, index) =>
        Math.abs(target - list.scrollLeft) < Math.abs(positions[closest] - list.scrollLeft)
          ? index : closest, 0));
    }
    update();
    const observer = new ResizeObserver(update);
    observer.observe(list);
    list.addEventListener('scroll', update, { passive: true });
    return () => {
      observer.disconnect();
      list.removeEventListener('scroll', update);
    };
  }, [items.length]);

  function move(index: number) {
    const reduced = document.documentElement.dataset.reducedMotion === 'true' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.current?.scrollTo({ left: points[index], behavior: reduced ? 'instant' : 'smooth' });
  }

  return (
    <div className={`home-carousel ${className}`}>
      {points.length > 1 && (
        <div className="carousel-arrows" aria-label={`Desplazar ${label}`}>
          <PixelButton icon="previous" variant="secondary" size="sm" type="button" aria-controls={id}
            disabled={selected === 0} onClick={() => move(selected - 1)}>Anterior</PixelButton>
          <PixelButton icon="next" variant="secondary" size="sm" type="button" aria-controls={id}
            disabled={selected === points.length - 1} onClick={() => move(selected + 1)}>Siguiente</PixelButton>
        </div>
      )}
      <ul className="carousel-track" id={id} aria-label={label} ref={track} onFocus={(event) => {
        const item = event.target.closest('li');
        if (!item) return;
        const trackBounds = event.currentTarget.getBoundingClientRect();
        const itemBounds = item.getBoundingClientRect();
        if (itemBounds.left < trackBounds.left || itemBounds.right > trackBounds.right)
          item.scrollIntoView({ block: 'nearest', inline: 'start', behavior: 'instant' });
      }}>
        {items.map(({ id, content }) => <li key={id}>{content}</li>)}
      </ul>
      {indicators && points.length > 1 && (
        <p className="carousel-position" role="status">Posición {selected + 1} de {points.length}</p>
      )}
    </div>
  );
}
