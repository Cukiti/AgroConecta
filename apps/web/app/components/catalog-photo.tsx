'use client';

import Image from 'next/image';
import { useState, type ReactNode } from 'react';
import { apiBase } from './auth-provider';

export function CatalogPhoto({ path, fallback, cover = false, initialVariant = 'thumbnail', alt = '' }: {
  path?: string;
  fallback: ReactNode;
  cover?: boolean;
  initialVariant?: 'thumbnail' | 'full';
  alt?: string;
}) {
  const [failed, setFailed] = useState<{ path: string; all: boolean }>();
  const [portrait, setPortrait] = useState<string>();
  if (!path || (path === failed?.path && failed.all)) return fallback;
  const [pathname, query = ''] = path.split('?');
  const params = new URLSearchParams(query);
  const otherVariant = initialVariant === 'thumbnail' ? 'full' : 'thumbnail';
  const variant = failed?.path === path ? otherVariant : initialVariant;
  params.set('variant', variant);
  const url = `${apiBase}${pathname}?${params}`;
  const image = (
    <Image
      src={url}
      alt={alt}
      width={initialVariant === 'full' ? 960 : 320}
      height={initialVariant === 'full' ? 720 : 240}
      unoptimized
      className="catalog-photo"
      sizes="(max-width: 660px) 48vw, (max-width: 1200px) 31vw, 280px"
      onLoad={({ currentTarget }) => {
        if (cover && currentTarget.naturalHeight > currentTarget.naturalWidth) setPortrait(url);
      }}
      onError={() => setFailed({ path, all: variant === otherVariant })}
    />
  );
  return cover ? (
    <span className="catalog-cover" data-portrait={portrait === url || undefined}>
      {portrait === url && <span className="catalog-cover-blur" style={{ backgroundImage: `url("${url}")` }} />}
      {image}
    </span>
  ) : image;
}
