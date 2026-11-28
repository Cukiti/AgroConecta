'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { producerSummarySchema, productPublicSchema, z } from '@agroconecta/contracts';
import { catalogHref } from '../lib/catalog-query';
import { pluralize } from './format';
import { HomeCarousel } from './home-carousel';
import { PixelButton, PixelLink } from './pixel-controls';
import { PixelIcon } from './pixel-icon';
import { ProducerCard } from './producer-card';
import { categoryIcon, ProductCard } from './product-card';
import { useShopping } from './shopping-access';
import { EmptyState, Skeleton } from './ui';
import { useRemote } from './workspace-access';

const count = z.object({ total: z.number().int().nonnegative() });
const producersSchema = z.object({ data: z.array(producerSummarySchema), meta: count.optional() });
const productsSchema = z.object({ data: z.array(productPublicSchema), meta: count.optional() });
const categoriesSchema = z.object({ data: z.array(z.object({ code: z.string(), label: z.string() })) });

function ShelfError({ label, reload }: { label: string; reload: () => void }) {
  return (
    <div className="notice">
      <p role="alert">No pudimos cargar {label}.</p>
      <PixelButton icon="refresh" type="button" onClick={reload}>Reintentar</PixelButton>
    </div>
  );
}

function ShelfLoading({ label }: { label: string }) {
  return (
    <div className="home-shelf-loading" role="status">
      <span className="visually-hidden">Cargando {label}…</span>
      {[1, 2, 3].map((key) => <Skeleton key={key} height="9rem" />)}
    </div>
  );
}

function MarketCount({ value, singular, plural }: { value: number; singular: string; plural: string }) {
  const target = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const element = target.current;
    if (!element || value <= 1 || !('IntersectionObserver' in window)) return;
    let frame = 0;
    const reduced = () => document.documentElement.dataset.reducedMotion === 'true' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      if (reduced()) return;
      const start = performance.now();
      const countUp = (time: number) => {
        const progress = Math.min(1, (time - start) / 220);
        if (reduced()) {
          setShown(value);
          return;
        }
        setShown(Math.round(value * (1 - (1 - progress) ** 3)));
        if (progress < 1) frame = requestAnimationFrame(countUp);
      };
      frame = requestAnimationFrame(countUp);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);
  return (
    <p>
      <span className="visually-hidden">{pluralize(value, singular, plural)}</span>
      <span ref={target} aria-hidden="true">{pluralize(shown, singular, plural)}</span>
    </p>
  );
}

export function HomeMarket() {
  const categories = useRemote('/categories', categoriesSchema);
  const shopping = useShopping();
  const enabled = shopping.data?.data.enabled;
  const products = useRemote(enabled ? '/products?availability=available&pageSize=8' : null, productsSchema);
  const producers = useRemote('/producers?pageSize=4', producersSchema);
  const market = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!market.current || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || !(entry.target instanceof HTMLElement)) continue;
        entry.target.dataset.revealed = 'true';
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -30px' });
    market.current.querySelectorAll('[data-home-reveal]').forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);
  const productTotal = products.data?.meta?.total;
  const producerTotal = producers.data?.meta?.total;

  return (
    <div className="home-market" ref={market}>
      <section className="home-shelf" aria-labelledby="home-categories" data-home-reveal>
        <h2 id="home-categories">Explora por categoría</h2>
        {categories.error ? <ShelfError label="las categorías" reload={categories.reload} />
          : !categories.data ? <ShelfLoading label="categorías" />
          : !categories.data.data.length ? <p>Las categorías aparecerán cuando estén disponibles.</p>
          : <HomeCarousel label="Categorías del mercado" className="category-carousel" items={categories.data.data.map(({ code, label }) => ({
            id: code,
            content: <Link href={catalogHref({ categoryId: code })} className="category-chip">
              <PixelIcon name={categoryIcon(code)} /> {label}
            </Link>,
          }))} />}
      </section>
      {enabled !== false && <section className="home-shelf" aria-labelledby="home-fresh" data-home-reveal>
        <div className="shelf-heading">
          <h2 id="home-fresh">Frescos de hoy</h2>
          <PixelLink icon="catalog" href="/productos">Ver todos los productos</PixelLink>
        </div>
        {shopping.error ? <ShelfError label="los productos" reload={shopping.reload} />
          : products.error ? <ShelfError label="los productos" reload={products.reload} />
          : !products.data ? <ShelfLoading label="productos" />
          : !products.data.data.length ? <EmptyState title="Aún no hay productos disponibles" />
          : <HomeCarousel label="Productos frescos" className="fresh-carousel" indicators items={products.data.data.map((product) => ({
            id: product.id,
            content: <ProductCard product={product} businessName={product.producer.businessName} producerLocation={product.producer.location} />,
          }))} />}
      </section>}
      <section className="home-shelf" aria-labelledby="home-producers-title" data-home-reveal>
        <div className="shelf-heading">
          <h2 id="home-producers-title">Conoce a quienes cultivan</h2>
          <PixelLink icon="producers" href="/productores">Explorar productores</PixelLink>
        </div>
        {producers.error ? <ShelfError label="los productores" reload={producers.reload} />
          : !producers.data ? <ShelfLoading label="fincas" />
          : !producers.data.data.length ? <EmptyState title="Aún no hay fincas públicas" />
          : <div className="home-producer-grid">
            {producers.data.data.map((producer) => (
              <ProducerCard key={producer.id} producer={producer} heading="h3" featured />
            ))}
          </div>}
      </section>
      <section className="home-how" aria-labelledby="home-how" data-home-reveal>
        <h2 id="home-how">Cómo funciona</h2>
        <ol className="home-steps">
          <li><PixelIcon name="catalog" /><h3>Elige lo que necesitas</h3><p>Explora la cosecha por producto, categoría o provincia.</p></li>
          <li><PixelIcon name="edit" /><h3>Pide y conversa</h3><p>Confirma la cantidad y habla con quien cultiva desde tu pedido.</p></li>
          <li><PixelIcon name="producers" /><h3>Recibe tu compra</h3><p>Retira en finca o coordina la modalidad de entrega disponible.</p></li>
        </ol>
      </section>
      {(productTotal !== undefined || producerTotal !== undefined) && (
        <section className="home-counts" aria-label="El mercado en cifras">
          {producerTotal !== undefined && <MarketCount key={`producer-${producerTotal}`} value={producerTotal} singular="productor verificado" plural="productores verificados" />}
          {productTotal !== undefined && <MarketCount key={`product-${productTotal}`} value={productTotal} singular="producto disponible" plural="productos disponibles" />}
        </section>
      )}
    </div>
  );
}
