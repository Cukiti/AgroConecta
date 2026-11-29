import { provinceForLocation, type ProducerSummary } from '@agroconecta/contracts';
import { VerifiedProducer } from './verified-producer';
import Link from 'next/link';
import { CatalogPhoto } from './catalog-photo';
import { PixelIcon } from './pixel-icon';
import { PixelLink } from './pixel-controls';
import { pluralize } from './format';

function farmInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2)
    .map((part) => Array.from(part)[0]).join('').toLocaleUpperCase('es-DO');
}

export function FarmAvatar({ producer }: { producer: ProducerSummary }) {
  return (
    <span className="farm-avatar" aria-hidden="true">
      <CatalogPhoto path={producer.photo?.url} sizes="80px" fallback={<span>{farmInitials(producer.businessName)}</span>} />
    </span>
  );
}

export function ProducerCard({
  producer,
  heading: Heading = 'h2',
  featured = false,
  directory = false,
}: {
  producer: ProducerSummary;
  heading?: 'h2' | 'h3';
  featured?: boolean;
  directory?: boolean;
}) {
  const href = `/productores/${producer.id}`;
  if (directory) return (
    <article className="farm-directory-card">
      <div className="farm-card-cover" aria-hidden="true">
        <CatalogPhoto path={producer.photo?.url} fallback={<span className="farm-valley" />} />
        <FarmAvatar producer={producer} />
      </div>
      <div className="farm-card-body">
        <Heading>{producer.businessName} <VerifiedProducer /></Heading>
        <p className="farm-location">{provinceForLocation(producer.location) ?? producer.location}</p>
        <p className="farm-rating">
          {producer.ratingCount && producer.ratingAverage != null
            ? <><span aria-hidden="true">★ </span>{producer.ratingAverage.toLocaleString('es-DO')} de 5 · {pluralize(producer.ratingCount, 'valoración', 'valoraciones')}</>
            : 'Sin valoraciones'}
        </p>
        <PixelLink icon="producers" variant="secondary" href={href} aria-label={`Ver finca: ${producer.businessName}`}>
          Ver finca
        </PixelLink>
      </div>
    </article>
  );
  return (
    <article className="public-card producer-card" data-featured={featured || undefined}>
      <Link href={href} prefetch={false} className="pixel-control catalog-hit">
        <div className="producer-cover">
          <CatalogPhoto path={producer.photo?.url} fallback={
            <div className="photo-placeholder" aria-hidden="true">
              {!featured && <><PixelIcon name="brand-tree" /><span>Sin foto de perfil</span></>}
            </div>
          } />
          {featured && <span className="producer-initials" aria-hidden="true">{farmInitials(producer.businessName)}</span>}
        </div>
        <Heading>{producer.businessName}&nbsp;<VerifiedProducer /></Heading>
        <p>{producer.location}</p>
        {producer.ratingCount ? <p>★ {producer.ratingAverage}/5</p> : null}
        <span className="catalog-action">Ver perfil y catálogo</span>
      </Link>
    </article>
  );
}
