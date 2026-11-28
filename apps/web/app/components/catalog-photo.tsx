'use client';

import Image from 'next/image';
import { useState, type ReactNode } from 'react';
import { apiBase } from './auth-provider';

export function CatalogPhoto({ path, fallback }: { path?: string; fallback: ReactNode }) {
  const [failed, setFailed] = useState<string>();
  if (!path || path === failed) return fallback;
  const [pathname, query = ''] = path.split('?');
  const params = new URLSearchParams(query);
  params.set('variant', 'thumbnail');
  return (
    <Image
      src={`${apiBase}${pathname}?${params}`}
      alt=""
      width={320}
      height={240}
      unoptimized
      className="catalog-photo"
      onError={() => setFailed(path)}
    />
  );
}
