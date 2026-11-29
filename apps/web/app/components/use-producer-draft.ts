'use client';

import { useEffect } from 'react';
import { confirmAction } from './confirm-action';

export function useProducerDraft(dirty: boolean, prompt: string) {
  useEffect(() => {
    if (!dirty) return;
    let approved = false;
    let reset = 0;
    const warn = (event: BeforeUnloadEvent) => {
      if (!approved) event.preventDefault();
    };
    const guard = (event: MouseEvent) => {
      if (approved || event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        !(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>('a[href]');
      if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
      const target = new URL(link.href);
      if (target.origin !== location.origin ||
        (target.pathname === location.pathname && target.search === location.search)) return;
      event.preventDefault();
      event.stopPropagation();
      void confirmAction(prompt, 'Descartar cambios').then((discard) => {
        if (!discard || !link.isConnected) return;
        approved = true;
        link.click();
        reset = window.setTimeout(() => { approved = false; }, 1000);
      });
    };
    document.addEventListener('click', guard, true);
    window.addEventListener('beforeunload', warn);
    return () => {
      document.removeEventListener('click', guard, true);
      window.removeEventListener('beforeunload', warn);
      window.clearTimeout(reset);
    };
  }, [dirty, prompt]);
}
