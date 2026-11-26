'use client';

import { useEffect, useState } from 'react';

const sizes = [100, 125, 150, 200] as const;
const storageKey = 'agroconecta:text-size';

export function AccessibilityMenu() {
  const [size, setSize] = useState<number>(100);
  useEffect(() => {
    function restore() {
      try {
        const value = Number(localStorage.getItem(storageKey));
        const valid = sizes.find((option) => option === value) ?? 100;
        document.documentElement.setAttribute('data-text-size', String(valid));
        setSize(valid);
      } catch {
        /* Browser storage is optional. */
      }
    }
    restore();
    window.addEventListener('storage', restore);
    return () => window.removeEventListener('storage', restore);
  }, []);
  function change(value: number) {
    document.documentElement.setAttribute('data-text-size', String(value));
    setSize(value);
    try {
      localStorage.setItem(storageKey, String(value));
    } catch {
      /* Applies for this visit. */
    }
  }
  return (
    <details className="accessibility-menu">
      <summary>Accesibilidad</summary>
      <fieldset>
        <legend>Tamaño de letras y botones</legend>
        {sizes.map((value) => (
          <label key={value}>
            <input
              type="radio"
              name="text-size"
              checked={value === size}
              onChange={() => change(value)}
            />{' '}
            {value}%
          </label>
        ))}
      </fieldset>
    </details>
  );
}
