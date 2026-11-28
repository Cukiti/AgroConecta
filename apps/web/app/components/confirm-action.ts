import { openDialog } from './dialog-focus';

let activeConfirmation: HTMLDialogElement | undefined;

export function confirmAction(
  message: string,
  action: string,
  variant: 'primary' | 'danger' = 'danger',
): Promise<boolean> {
  if (activeConfirmation) return Promise.resolve(false);
  const dialog = document.createElement('dialog');
  activeConfirmation = dialog;
  dialog.className = 'ui-dialog';
  dialog.setAttribute('aria-label', message);
  const prompt = document.createElement('p');
  prompt.textContent = message;
  const form = document.createElement('form');
  form.method = 'dialog';
  form.className = 'workspace-actions';
  const back = document.createElement('button');
  back.value = 'cancel';
  back.className = 'btn btn-secondary';
  back.textContent = 'Volver';
  back.autofocus = true;
  const confirm = document.createElement('button');
  confirm.value = 'confirm';
  confirm.className = `btn btn-${variant}`;
  confirm.textContent = action;
  form.append(back, confirm);
  dialog.append(prompt, form);
  document.body.append(dialog);
  return new Promise((resolve) => {
    openDialog(dialog, () => {
      activeConfirmation = undefined;
      dialog.remove();
      resolve(dialog.returnValue === 'confirm');
    });
  });
}
