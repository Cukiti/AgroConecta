'use client';
import Image from 'next/image';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { pixelAssets, type PixelName } from './pixel-assets';
export type PixelState = 'idle' | 'pending' | 'success' | 'error';
type PixelIconProps = { name: PixelName; variant?: 'on-light' | 'on-dark'; state?: PixelState };
export function PixelIcon(props: PixelIconProps) {
  return <PixelGlyph key={`${props.name}-${props.variant ?? 'on-light'}`} {...props} />;
}
function PixelGlyph({ name, variant = 'on-light', state = 'idle' }: PixelIconProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);
  const stateRef = useRef(state);
  const prepareRef = useRef<() => void>(() => {});
  const source = `/pixel/${name}-${variant}`;
  useEffect(() => {
    let alive = true,
      requested = false;
    const image = new window.Image();
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const prepare = () => {
      if (requested || motion.matches || document.documentElement.dataset.reducedMotion === 'true') return;
      requested = true;
      image.onload = () => {
        if (alive) setReady(true);
      };
      image.onerror = () => {
        requested = false;
        if (alive) setReady(false);
      };
      image.src = `${source}.sheet.png`;
    };
    prepareRef.current = prepare;
    const control = ref.current?.closest('button,a,label,summary');
    control?.addEventListener('pointerenter', prepare);
    control?.addEventListener('focus', prepare);
    const changed = () => {
      if (!motion.matches && stateRef.current !== 'idle') prepare();
    };
    motion.addEventListener('change', changed);
    if (stateRef.current !== 'idle') prepare();
    return () => {
      alive = false;
      image.onload = null;
      image.onerror = null;
      control?.removeEventListener('pointerenter', prepare);
      control?.removeEventListener('focus', prepare);
      motion.removeEventListener('change', changed);
    };
  }, [source]);
  useEffect(() => {
    stateRef.current = state;
    if (state !== 'idle') prepareRef.current();
  }, [state]);
  const effective = pixelAssets[name].async ? state : 'idle';
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className="pixel-icon"
      data-icon={name}
      data-state={effective}
      data-ready={ready}
      style={
        {
          '--pixel-sheet': `url("${source}.sheet.png")`,
          '--pixel-frames': pixelAssets[name].frames,
        } as CSSProperties
      }
    >
      <Image
        className="pixel-fallback"
        src={`${source}.png`}
        alt=""
        width={32}
        height={32}
        unoptimized
        loading="lazy"
      />
      <span className="pixel-frames" />
    </span>
  );
}
export function PixelMotionRoot() {
  useEffect(() => {
    const changed = () =>
      document.documentElement.classList.toggle('pixel-motion-paused', document.hidden);
    document.addEventListener('visibilitychange', changed);
    changed();
    return () => {
      document.removeEventListener('visibilitychange', changed);
      document.documentElement.classList.remove('pixel-motion-paused');
    };
  }, []);
  return null;
}
