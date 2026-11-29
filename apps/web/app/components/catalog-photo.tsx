'use client';

import { useState, type ReactNode } from 'react';
import { apiBase } from './auth-provider';

export function CatalogPhoto({
  path, fallback, cover = false, initialVariant = 'thumbnail', alt = '',
  sizes = '(max-width: 660px) 48vw, (max-width: 1200px) 31vw, 280px', eager = false,
}: {
  path?: string;
  fallback: ReactNode;
  cover?: boolean;
  initialVariant?: 'thumbnail' | 'full';
  alt?: string;
  sizes?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState<{ path: string; retry: 'full' | 'thumbnail' | null }>();
  const [portrait, setPortrait] = useState<{ path: string; url: string }>();
  const failure = failed?.path === path ? failed : undefined;
  if (!path || failure?.retry === null) return fallback;
  const [pathname, query = ''] = path.split('?');
  const params = new URLSearchParams(query);
  const variantUrl = (variant: 'full' | 'thumbnail') => {
    params.set('variant', variant);
    return `${apiBase}${pathname}?${params}`;
  };
  const url = variantUrl(failure?.retry ?? initialVariant);
  const responsive = cover && !failure && !/^\d+px$/.test(sizes);
  const portraitUrl = portrait?.path === path ? portrait.url : undefined;
  // The media endpoint already serves two validated WebP variants, including authenticated photos.
  /* eslint-disable @next/next/no-img-element */
  const image = (
    <img
      src={url}
      srcSet={responsive ? `${variantUrl('thumbnail')} 320w, ${variantUrl('full')} 1600w` : undefined}
      sizes={responsive ? sizes : undefined}
      alt={alt}
      width={initialVariant === 'full' ? 960 : 320}
      height={initialVariant === 'full' ? 720 : 240}
      className="catalog-photo"
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      onLoad={({ currentTarget }) => {
        if (cover && currentTarget.naturalHeight > currentTarget.naturalWidth)
          setPortrait({ path, url: currentTarget.currentSrc });
      }}
      onError={({ currentTarget }) => {
        const variant = new URL(currentTarget.currentSrc || url, window.location.href).searchParams.get('variant');
        if (portraitUrl) setPortrait(undefined);
        setFailed({ path, retry: failure ? null : variant === 'full' ? 'thumbnail' : 'full' });
      }}
    />
  );
  /* eslint-enable @next/next/no-img-element */
  return cover ? (
    <span className="catalog-cover" data-portrait={!!portraitUrl || undefined}>
      {portraitUrl && <span className="catalog-cover-blur" style={{ backgroundImage: `url("${portraitUrl}")` }} />}
      {image}
    </span>
  ) : image;
}
