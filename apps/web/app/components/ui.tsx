'use client';

import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from 'react';
import { openDialog } from './dialog-focus';
import { PixelButton } from './pixel-controls';
import { PixelIcon } from './pixel-icon';

type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

export function StatusChip({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className="status-chip" data-tone={tone}>{children}</span>;
}

export function Card({
  interactive,
  selected,
  className = '',
  ...props
}: ComponentProps<'article'> & { interactive?: boolean; selected?: boolean }) {
  return (
    <article
      {...props}
      className={`ui-card ${className}`}
      data-interactive={interactive || undefined}
      data-selected={selected || undefined}
    />
  );
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <PixelIcon name="brand-tree" />
      <h2>{title}</h2>
      {children}
      {action}
    </div>
  );
}

export function Skeleton({ width, height }: { width?: string; height?: string }) {
  return <span aria-hidden="true" className="ui-skeleton" style={{ width, height }} />;
}

export function Toast({ message, tone }: { message: string; tone: 'success' | 'danger' | 'info' }) {
  return (
    <>
      <div className="toast-message" data-tone={tone} role="status">
        {tone !== 'danger' ? message : ''}
      </div>
      <div className="toast-message" data-tone={tone} role="alert">
        {tone === 'danger' ? message : ''}
      </div>
    </>
  );
}

export function Modal({
  title,
  open,
  onDismiss,
  placement = 'center',
  className = '',
  onKeyDown,
  guarded = false,
  children,
}: {
  title: string;
  open: boolean;
  onDismiss: () => void;
  placement?: 'center' | 'end' | 'popover' | 'bottom';
  className?: string;
  onKeyDown?: ComponentProps<'dialog'>['onKeyDown'];
  guarded?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const dismiss = useRef(onDismiss);
  useEffect(() => { dismiss.current = onDismiss; }, [onDismiss]);
  useEffect(() => {
    if (!open || !dialog.current) return;
    return openDialog(dialog.current, () => dismiss.current());
  }, [open]);
  return (
    <dialog ref={dialog} className={`ui-dialog ${className}`} data-placement={placement} aria-labelledby={id}
      onKeyDown={onKeyDown} onCancel={guarded ? (event) => {
        event.preventDefault();
        onDismiss();
      } : undefined}>
      <div className="ui-dialog-heading">
        <h2 id={id}>{title}</h2>
        <PixelButton type="button" icon="previous" variant="ghost" onClick={onDismiss}>Cerrar</PixelButton>
      </div>
      {children}
    </dialog>
  );
}
