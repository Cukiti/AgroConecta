'use client';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
let visited = false;
export function BrandTree() {
  const [ready, setReady] = useState(false),
    [playing, setPlaying] = useState(false);
  const playRef = useRef<() => void>(() => {});
  useEffect(() => {
    let alive = true,
      loaded = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = window.matchMedia('(max-width: 760px)');
    const image = new window.Image();
    const stop = () => {
      clearTimeout(timer);
      if (alive) setPlaying(false);
    };
    const start = () => {
      if (!alive || motion.matches || document.hidden || document.documentElement.dataset.reducedMotion === 'true') return;
      visited = true;
      clearTimeout(timer);
      setPlaying(true);
      timer = setTimeout(() => {
        if (alive) setPlaying(false);
      }, 1200);
    };
    const prepare = () => {
      if (motion.matches || document.documentElement.dataset.reducedMotion === 'true') return;
      if (loaded) {
        start();
        return;
      }
      image.onload = () => {
        if (!alive) return;
        loaded = true;
        setReady(true);
        start();
      };
      image.onerror = () => {
        if (alive) setReady(false);
      };
      image.src = `/pixel/tree-${mobile.matches ? 'mobile' : 'desktop'}.sheet.png`;
    };
    playRef.current = prepare;
    if (!visited) {
      prepare();
    }
    const resized = () => {
      loaded = false;
      setReady(false);
      stop();
    };
    const visibility = () => {
      if (document.hidden) stop();
    };
    motion.addEventListener('change', stop);
    mobile.addEventListener('change', resized);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      alive = false;
      clearTimeout(timer);
      image.onload = null;
      image.onerror = null;
      motion.removeEventListener('change', stop);
      mobile.removeEventListener('change', resized);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);
  return (
    <div
      className="brand-tree"
      aria-hidden="true"
      data-ready={ready}
      data-playing={playing}
      onPointerEnter={() => playRef.current()}
    >
      <picture className="tree-static">
        <source media="(max-width: 760px)" srcSet="/pixel/tree-mobile.png" />
        <Image
          src="/pixel/tree-desktop.png"
          width={384}
          height={320}
          alt=""
          unoptimized
          loading="eager"
        />
      </picture>
      <span className="tree-frames" />
    </div>
  );
}
