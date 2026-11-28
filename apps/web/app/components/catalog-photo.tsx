'use client';

import Image from 'next/image';
import { useState, type ReactNode } from 'react';
import { apiBase } from './auth-provider';

export function CatalogPhoto({ path, fallback, cover = false }: {
  path?: string;
  fallback: ReactNode;
  cover?: boolean;
}) {
  const [failed, setFailed] = useState<{ path: string; all: boolean }>();
  const [portrait, setPortrait] = useState<string>();
  if (!path || (path === failed?.path && failed.all)) return fallback;
  const [pathname, query = ''] = path.split('?');
  const params = new URLSearchParams(query);
  const variant = failed?.path === path ? 'full' : 'thumbnail';
  params.set('variant', variant);
  const url = `${apiBase}${pathname}?${params}`;
  const image = (
    <Image
      src={url}
      alt=""
      width={320}
      height={240}
      unoptimized
      className="catalog-photo"
      sizes="(max-width: 660px) 48vw, (max-width: 1200px) 31vw, 280px"
      onLoad={({ currentTarget }) => {
        if (cover && currentTarget.naturalHeight > currentTarget.naturalWidth) setPortrait(url);
      }}
      onError={() => setFailed({ path, all: variant === 'full' })}
    />
  );
  return cover ? (
    <span className="catalog-cover" data-portrait={portrait === url || undefined}>
      {portrait === url && <span className="catalog-cover-blur" style={{ backgroundImage: `url("${url}")` }} />}
      {image}
    </span>
  ) : image;
}
