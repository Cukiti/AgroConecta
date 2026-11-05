import type { ProducerSummary } from '@agroconecta/contracts';
import Image from 'next/image';
import Link from 'next/link';
import { apiBase } from './auth-provider';
import { PixelLink } from './pixel-controls';
import { PixelIcon } from './pixel-icon';

export function ProducerCard({
  producer,
  heading: Heading = 'h2',
}: {
  producer: ProducerSummary;
  heading?: 'h2' | 'h3';
}) {
  const href = `/productores/${producer.id}`;
  return (
    <article className="public-card producer-card">
      <Link href={href}>
        {producer.photo ? (
          <Image
            src={`${apiBase}${producer.photo.url}?variant=thumbnail`}
            width={280}
            height={200}
            unoptimized
            alt={`Foto de ${producer.businessName}`}
            className="catalog-photo"
          />
        ) : (
          <div className="photo-placeholder" aria-hidden="true">
            <PixelIcon name="brand-tree" />
            <span>Sin foto de perfil</span>
          </div>
        )}
        <Heading>{producer.businessName}</Heading>
      </Link>
      <p>{producer.location}</p>
      <PixelLink icon="catalog" href={href}>
        Ver perfil y catálogo
      </PixelLink>
    </article>
  );
}
