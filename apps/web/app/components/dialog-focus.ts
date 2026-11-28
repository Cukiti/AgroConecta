export function openDialog(dialog: HTMLDialogElement, onClose: () => void) {
  const trigger = document.activeElement;
  const trapTab = (event: KeyboardEvent) => {
    if (event.key !== 'Tab') return;
    const targets = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'a[href], button, input, select, textarea, summary, [tabindex]',
      ),
    ).filter((element) =>
      element.tabIndex >= 0 && !element.matches(':disabled, [inert], [inert] *') &&
      element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible',
    );
    const first = targets[0];
    const last = targets.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  };
  const restore = () => {
    dialog.removeEventListener('keydown', trapTab);
    if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
  };
  const close = () => {
    restore();
    onClose();
  };
  dialog.addEventListener('keydown', trapTab);
  dialog.addEventListener('close', close, { once: true });
  dialog.showModal();
  return () => {
    dialog.removeEventListener('close', close);
    dialog.close();
    restore();
  };
}
