import type { ProducerSummary } from '@agroconecta/contracts';
import { VerifiedProducer } from './verified-producer';
import Image from 'next/image';
import Link from 'next/link';
import { apiBase } from './auth-provider';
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
      <Link href={href} className="pixel-control catalog-hit">
        {producer.photo ? (
          <Image
            src={`${apiBase}${producer.photo.url}?variant=thumbnail`}
            width={280}
            height={200}
            unoptimized
            alt=""
            className="catalog-photo"
          />
        ) : (
          <div className="photo-placeholder" aria-hidden="true">
            <PixelIcon name="brand-tree" />
            <span>Sin foto de perfil</span>
          </div>
        )}
        <Heading>{producer.businessName}&nbsp;<VerifiedProducer /></Heading>
        <p>{producer.location}</p>
        {producer.ratingCount ? <p>★ {producer.ratingAverage}/5</p> : null}
        <span className="catalog-action">Ver perfil y catálogo</span>
      </Link>
    </article>
  );
}
