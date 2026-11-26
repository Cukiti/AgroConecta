/** Accessible confirmation for actions started by a user in the browser. */
export function confirmAction(message: string): Promise<boolean> {
  const trigger = document.activeElement;
  const dialog = document.createElement('dialog');
  dialog.className = 'confirm-action';
  dialog.setAttribute('aria-label', message);
  const prompt = document.createElement('p');
  prompt.textContent = message;
  const form = document.createElement('form');
  form.method = 'dialog';
  form.className = 'workspace-actions';
  const back = document.createElement('button');
  back.value = 'cancel';
  back.className = 'pixel-control secondary';
  back.textContent = 'Volver';
  back.autofocus = true;
  const confirm = document.createElement('button');
  confirm.value = 'confirm';
  confirm.className = 'pixel-control';
  confirm.textContent = 'Confirmar';
  form.append(back, confirm);
  dialog.append(prompt, form);
  document.body.append(dialog);
  return new Promise((resolve) => {
    dialog.addEventListener(
      'close',
      () => {
        dialog.remove();
        if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
        resolve(dialog.returnValue === 'confirm');
      },
      { once: true },
    );
    dialog.showModal();
  });
}
