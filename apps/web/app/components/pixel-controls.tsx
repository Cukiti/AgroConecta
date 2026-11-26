'use client';
import Link from 'next/link';
import type { ComponentProps } from 'react';
import { PixelIcon, type PixelState } from './pixel-icon';
import type { PixelName } from './pixel-assets';
type Decoration = { icon: PixelName; pixelState?: PixelState };
export function PixelButton({
  icon,
  pixelState = 'idle',
  children,
  className = '',
  ...props
}: ComponentProps<'button'> & Decoration) {
  const dark = !className.split(/\s+/).includes('secondary');
  return (
    <button aria-busy={pixelState === 'pending' || undefined} {...props} className={`pixel-control ${className}`}>
      <PixelIcon name={icon} state={pixelState} variant={dark ? 'on-dark' : 'on-light'} />
      <span className="pixel-label">{children}</span>
    </button>
  );
}
export function PixelLink({
  icon,
  children,
  className = '',
  ...props
}: ComponentProps<typeof Link> & Pick<Decoration, 'icon'>) {
  const dark =
    className.split(/\s+/).includes('button') && !className.split(/\s+/).includes('secondary');
  return (
    <Link
      {...props}
      prefetch={props.prefetch ?? false}
      className={`pixel-control pixel-link ${className}`}
    >
      <PixelIcon name={icon} variant={dark ? 'on-dark' : 'on-light'} />
      <span className="pixel-label">{children}</span>
    </Link>
  );
}
