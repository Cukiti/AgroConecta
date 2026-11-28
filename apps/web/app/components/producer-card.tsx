import type { ProducerSummary } from '@agroconecta/contracts';
import { VerifiedProducer } from './verified-producer';
import Link from 'next/link';
import { CatalogPhoto } from './catalog-photo';
import { PixelIcon } from './pixel-icon';

export function ProducerCard({
  producer,
  heading: Heading = 'h2',
  featured = false,
}: {
  producer: ProducerSummary;
  heading?: 'h2' | 'h3';
  featured?: boolean;
}) {
  const href = `/productores/${producer.id}`;
  const initials = producer.businessName.trim().split(/\s+/).slice(0, 2)
    .map((part) => Array.from(part)[0]).join('').toLocaleUpperCase('es-DO');
  return (
    <article className="public-card producer-card" data-featured={featured || undefined}>
      <Link href={href} prefetch={false} className="pixel-control catalog-hit">
        <div className="producer-cover">
          <CatalogPhoto path={producer.photo?.url} fallback={
            <div className="photo-placeholder" aria-hidden="true">
              {!featured && <><PixelIcon name="brand-tree" /><span>Sin foto de perfil</span></>}
            </div>
          } />
          {featured && <span className="producer-initials" aria-hidden="true">{initials}</span>}
        </div>
        <Heading>{producer.businessName}&nbsp;<VerifiedProducer /></Heading>
        <p>{producer.location}</p>
        {producer.ratingCount ? <p>★ {producer.ratingAverage}/5</p> : null}
        <span className="catalog-action">Ver perfil y catálogo</span>
      </Link>
    </article>
  );
}
