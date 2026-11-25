import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { statusLabel, statusTone } from '../lib/format';
import { Icon } from './Icon';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Keep keyboard focus inside a dialog and restore it to the trigger on close. */
function useDialogFocus(open: boolean, onClose: () => void) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    const focusables = dialog?.querySelectorAll<HTMLElement>(FOCUSABLE);
    focusables?.[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const items = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const first = items.at(0);
      const last = items.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previous?.focus();
    };
  }, [open, onClose]);

  return dialogRef;
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'warning';
  size?: 'sm' | 'md';
  loading?: boolean;
}): ReactNode {
  return (
    <button
      {...props}
      className={`btn btn--${variant} btn--${size}${props.className ? ` ${props.className}` : ''}`}
      disabled={props.disabled || loading}
    >
      {loading ? <span className="spinner spinner--sm" aria-hidden /> : null}
      {children}
    </button>
  );
}

export function Card({
  title,
  subtitle,
  action,
  children,
  className,
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}): ReactNode {
  return (
    <section className={`card${className ? ` ${className}` : ''}`}>
      {title ? (
        <header className="card__head">
          <div>
            <h2>{title}</h2>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          {action}
        </header>
      ) : null}
      <div className="card__body">{children}</div>
    </section>
  );
}

export function Badge({ status }: { status: string }): ReactNode {
  return <span className={`badge badge--${statusTone(status)}`}>{statusLabel(status)}</span>;
}

/** Status pill with an always-visible text label; color is never the only signal. */
export function StatusPill({ status, icon }: { status: string; icon?: string }): ReactNode {
  return (
    <span className={`badge badge--${statusTone(status)}`}>
      {icon ? <Icon name={icon} size={12} /> : null}
      {statusLabel(status)}
    </span>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}): ReactNode {
  return (
    <label className="field">
      <span className="field__label">{label}</span>
      {children}
      {error ? (
        <span className="field__error" role="alert">{error}</span>
      ) : hint ? (
        <span className="field__hint">{hint}</span>
      ) : null}
    </label>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>): ReactNode {
  return <input {...props} className={`input${props.className ? ` ${props.className}` : ''}`} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>): ReactNode {
  return <select {...props} className={`input${props.className ? ` ${props.className}` : ''}`} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>): ReactNode {
  return <textarea {...props} className={`input${props.className ? ` ${props.className}` : ''}`} />;
}

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  wide = false,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}): ReactNode {
  const dialogRef = useDialogFocus(open, onClose);

  if (!open) return null;
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        ref={dialogRef}
        className={`modal${wide ? ' modal--wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal__head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close dialog">
            <Icon name="x" size={18} />
          </button>
        </header>
        <div className="modal__body">{children}</div>
        {footer ? <footer className="modal__foot">{footer}</footer> : null}
      </div>
    </div>
  );
}

export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
}

/** Drive the shared confirm dialog from a page without native browser prompts. */
export function useConfirm() {
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const close = useCallback(() => setRequest(null), []);
  const ask = useCallback((next: ConfirmRequest) => setRequest(next), []);
  const accept = useCallback(() => {
    const action = request?.onConfirm;
    setRequest(null);
    if (action) void action();
  }, [request]);

  return {
    ask,
    dialog: {
      open: request !== null,
      title: request?.title ?? '',
      message: request?.message ?? '',
      confirmLabel: request?.confirmLabel,
      cancelLabel: request?.cancelLabel,
      danger: request?.danger,
      onConfirm: accept,
      onClose: close,
    },
  };
}

/** Replaces window.confirm() with an accessible, keyboard-operable dialog. */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}): ReactNode {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{cancelLabel}</Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="confirm__title">{message}</p>
    </Modal>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }): ReactNode {
  return (
    <div className="loading" role="status" aria-live="polite">
      <span className="spinner" aria-hidden />
      <span>{label}…</span>
    </div>
  );
}

export function Skeleton({
  variant = 'line',
  width,
  height,
}: {
  variant?: 'line' | 'circle' | 'block';
  width?: string;
  height?: number;
}): ReactNode {
  return (
    <span
      className={`skeleton skeleton--${variant}`}
      style={{ width, height }}
      aria-hidden
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}): ReactNode {
  return (
    <div className="empty">
      <Icon name="empty" size={28} />
      <strong>{title}</strong>
      {description ? <p>{description}</p> : null}
      {action}
    </div>
  );
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }): ReactNode {
  return (
    <div className="note note--error" role="alert">
      <span>{message}</span>
      {onRetry ? (
        <button type="button" className="btn btn--ghost btn--sm" onClick={onRetry}>
          <Icon name="refresh" size={14} />
          Retry
        </button>
      ) : null}
    </div>
  );
}

export function SuccessNote({ message }: { message: string }): ReactNode {
  return <div className="note note--success" role="status">{message}</div>;
}

export function OfflineNote({
  message = 'Offline — showing the last information we received.',
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}): ReactNode {
  return (
    <div className="note note--offline" role="status">
      <span>{message}</span>
      {onRetry ? (
        <button type="button" className="btn btn--ghost btn--sm" onClick={onRetry}>
          <Icon name="refresh" size={14} />
          Retry
        </button>
      ) : null}
    </div>
  );
}

export function PermissionNote({
  message = 'You do not have permission to view this information.',
}: {
  message?: string;
}): ReactNode {
  return <div className="note note--warn" role="alert">{message}</div>;
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}): ReactNode {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {description ? <p>{description}</p> : null}
      </div>
      {actions ? <div className="page-header__actions">{actions}</div> : null}
    </header>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = 'blue',
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: 'blue' | 'green' | 'amber' | 'red' | 'slate';
}): ReactNode {
  return (
    <article className={`stat stat--${tone}`}>
      <span className="stat__label">{label}</span>
      <strong className="stat__value">{value}</strong>
      {hint ? <span className="stat__hint">{hint}</span> : null}
    </article>
  );
}

export function Tabs<T extends string>({
  options,
  value,
  onChange,
  period = false,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  period?: boolean;
  label: string;
}): ReactNode {
  return (
    <div className={`tabs${period ? ' tabs--period' : ''}`} role="tablist" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={option.value === value}
          className={`tab${option.value === value ? ' tab--active' : ''}`}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function SearchPill({
  value,
  onChange,
  placeholder = 'Search',
  label = 'Search',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
}): ReactNode {
  return (
    <label className="search-pill">
      <Icon name="search" size={16} />
      <span className="sr-only">{label}</span>
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export function ProgressBar({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color?: string;
}): ReactNode {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="progress-row">
      <span>{label}</span>
      <span
        className="progress-row__track"
        role="progressbar"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
      >
        <span
          className="progress-row__fill"
          style={{ width: `${percent}%`, background: color ?? 'var(--primary)' }}
        />
      </span>
      <span className="muted">{value}</span>
    </div>
  );
}

export function TimelineItem({
  title,
  time,
  detail,
  tone = 'primary',
  badge,
}: {
  title: string;
  time?: string;
  detail?: string;
  tone?: 'primary' | 'danger' | 'warning';
  badge?: ReactNode;
}): ReactNode {
  return (
    <li className="timeline__item">
      <span className={`timeline__marker${tone === 'primary' ? '' : ` timeline__marker--${tone}`}`} aria-hidden />
      <div>
        <div className="timeline__title">
          <span>{title}</span>
          {time ? <time>{time}</time> : null}
        </div>
        {detail ? <p className="timeline__detail">{detail}</p> : null}
        {badge}
      </div>
    </li>
  );
}
