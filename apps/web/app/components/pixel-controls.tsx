'use client';
import Link from 'next/link';
import type { ComponentProps } from 'react';
import { PixelIcon, type PixelState } from './pixel-icon';
import type { PixelName } from './pixel-assets';
type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'danger-outline';
type ButtonSize = 'sm' | 'md' | 'lg';
type Decoration = { icon: PixelName; pixelState?: PixelState; variant?: ButtonVariant; size?: ButtonSize };

function iconVariant(variant: ButtonVariant | undefined) {
  return variant === 'primary' || variant === 'danger' ? 'on-dark' : 'on-light';
}

export function PixelButton({
  icon,
  pixelState = 'idle',
  variant,
  size = 'md',
  children,
  className = '',
  'aria-busy': busy,
  ...props
}: ComponentProps<'button'> & Decoration) {
  const appearance = variant ?? (
    icon === 'refresh' ? 'ghost' : className.split(/\s+/).includes('secondary') ? 'secondary' : 'primary'
  );
  return (
    <button
      aria-busy={busy || pixelState === 'pending' || undefined}
      {...props}
      className={`pixel-control btn btn-${appearance} btn-${size} ${className}`}
    >
      <PixelIcon name={icon} state={pixelState} variant={iconVariant(appearance)} />
      <span className="pixel-label">{children}</span>
    </button>
  );
}
export function PixelLink({
  icon,
  variant,
  size = 'md',
  children,
  className = '',
  ...props
}: ComponentProps<typeof Link> & Omit<Decoration, 'pixelState'>) {
  const classes = className.split(/\s+/);
  const appearance = variant ?? (
    classes.includes('button') ? (classes.includes('secondary') ? 'secondary' : 'primary') : undefined
  );
  const buttonClasses = appearance ? `btn btn-${appearance} btn-${size}` : '';
  return (
    <Link
      {...props}
      prefetch={props.prefetch ?? false}
      className={`pixel-control pixel-link ${buttonClasses} ${className}`}
    >
      <PixelIcon name={icon} variant={iconVariant(appearance)} />
      <span className="pixel-label">{children}</span>
    </Link>
  );
}
