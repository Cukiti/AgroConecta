'use client';

import { useEffect, useState } from 'react';

const sizes = [100, 125, 150, 200] as const;
const textKey = 'agroconecta:text-size';
const motionKey = 'agroconecta:reduce-motion';

export function useAccessibilitySettings() {
  const [size, setSize] = useState<number>(100);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    function restore() {
      try {
        const stored = Number(localStorage.getItem(textKey));
        const value = sizes.find((option) => option === stored) ?? 100;
        const motion = localStorage.getItem(motionKey) === 'true';
        document.documentElement.dataset.textSize = String(value);
        document.documentElement.dataset.reducedMotion = String(motion);
        setSize(value);
        setReduced(motion);
      } catch {
        // Without browser storage, settings still apply to the current visit.
      }
    }
    restore();
    window.addEventListener('storage', restore);
    return () => window.removeEventListener('storage', restore);
  }, []);
  function changeSize(value: number) {
    document.documentElement.dataset.textSize = String(value);
    setSize(value);
    try { localStorage.setItem(textKey, String(value)); } catch {}
  }
  function changeMotion(value: boolean) {
    document.documentElement.dataset.reducedMotion = String(value);
    setReduced(value);
    try { localStorage.setItem(motionKey, String(value)); } catch {}
  }
  return { size, reduced, changeSize, changeMotion };
}

export function AccessibilityControls({
  size, reduced, changeSize, changeMotion,
}: ReturnType<typeof useAccessibilitySettings>) {
  return (
    <div className="accessibility-options">
      <fieldset>
        <legend>Tamaño de letras y botones</legend>
        <div className="text-size-options">
          {sizes.map((value) => (
            <label key={value}>
              <input
                type="radio"
                name="text-size"
                checked={value === size}
                onChange={() => changeSize(value)}
              />
              {value}%
            </label>
          ))}
        </div>
      </fieldset>
      <label className="motion-setting">
        <input type="checkbox" checked={reduced} onChange={(event) => changeMotion(event.target.checked)} />
        Reducir movimiento
      </label>
    </div>
  );
}
