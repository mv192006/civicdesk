import { useEffect, useState } from 'react';
import { Loader2, X, Star, Inbox, AlertCircle } from 'lucide-react';
import { STATUS_STYLES, PRIORITY_STYLES } from '../utils/constants';

export const Spinner = ({ className = 'h-5 w-5' }) => <Loader2 className={`animate-spin ${className}`} aria-hidden="true" />;

export const PageLoader = ({ label = 'Loading…', skeleton = false }) => (
  <div role="status" className="py-8 text-slate-600">
    <div className="flex items-center justify-center gap-3 py-8"><Spinner className="h-6 w-6 text-brand-600" /><span>{label}</span></div>
    {skeleton && <div aria-hidden="true" className="table-scroll rounded border border-gray-300 bg-white p-4"><div className="grid min-w-[640px] grid-cols-4 gap-4">{Array.from({ length: 20 }, (_, i) => <span key={i} className="h-8 animate-pulse rounded bg-gray-200" />)}</div></div>}
  </div>
);

export const ErrorBanner = ({ message, onRetry }) =>
  message ? (
    <div role="alert" className="flex items-start gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="flex-1">{message}</div>
      {onRetry && (
        <button onClick={onRetry} className="font-semibold underline">
          Try again
        </button>
      )}
    </div>
  ) : null;

export const StatusBadge = ({ status }) => {
  const s = STATUS_STYLES[status] || STATUS_STYLES.Submitted;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded px-2.5 py-1 text-xs font-semibold ${s.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} aria-hidden="true" />
      {status}
    </span>
  );
};

export const PriorityBadge = ({ priority }) => (
  <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${PRIORITY_STYLES[priority] || PRIORITY_STYLES.Medium}`}>{priority}</span>
);

export const DueDateBadge = ({ dueDate, status }) => {
  if (!dueDate) return null;
  const closed = ['Resolved', 'Rejected'].includes(status);
  const hours = (new Date(dueDate).getTime() - Date.now()) / 3600000;
  const daysLate = Math.max(1, Math.ceil(Math.abs(hours) / 24));
  const style = closed || hours > 24 ? 'bg-emerald-100 text-emerald-800' : hours >= 0 ? 'bg-amber-100 text-amber-900' : 'bg-red-100 text-red-800';
  const label = closed ? `Due ${new Date(dueDate).toLocaleDateString()}` : hours < 0 ? `Overdue by ${daysLate} day${daysLate === 1 ? '' : 's'}` : `Due ${new Date(dueDate).toLocaleDateString()}`;
  return <span className={`inline-flex whitespace-nowrap rounded px-2 py-1 text-xs font-semibold ${style}`}>{label}</span>;
};

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
    <div>
      <h1 className="text-[30px] font-bold leading-tight">{title}</h1>
      {subtitle && <p className="mt-2 max-w-3xl text-base text-gray-700">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

export const StatCard = ({ icon: Icon, label, value, tone = '' }) => (
  <div className={`card flex items-center gap-4 border-l-4 p-4 ${tone.includes('amber') ? 'border-l-amber-500' : 'border-l-brand-600'}`}>
    {Icon && <Icon className="h-5 w-5 shrink-0 text-gray-600" aria-hidden="true" />}
    <div>
      <div className="text-2xl font-bold leading-none text-navy">{value}</div>
      <div className="mt-1 text-sm text-slate-600">{label}</div>
    </div>
  </div>
);

export const EmptyState = ({ icon: Icon = Inbox, title, message, action }) => (
  <div className="flex flex-col items-center px-6 py-14 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
      <Icon className="h-6 w-6" aria-hidden="true" />
    </div>
    <h3 className="font-semibold">{title}</h3>
    {message && <p className="mt-1 max-w-sm text-sm text-slate-600">{message}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const Field = ({ label, htmlFor, error, hint, required, children }) => (
  <div>
    <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium text-slate-700">
      {label}
      {required && <span className="text-red-600" aria-hidden="true"> *</span>}
    </label>
    {children}
    {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    {error && (
      <p role="alert" className="mt-1 text-xs text-red-600">
        {error}
      </p>
    )}
  </div>
);

export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        className={`max-h-[92vh] w-full overflow-y-auto rounded border border-gray-300 bg-white sm:rounded ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close dialog" className="min-h-11 min-w-11 rounded px-2 text-slate-600 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export const ConfirmDialog = ({ open, title, message, confirmLabel = 'Delete', onConfirm, onClose, loading }) => (
  <Modal open={open} onClose={onClose} title={title}>
    <p className="text-sm text-slate-600">{message}</p>
    <div className="mt-6 flex justify-end gap-2">
      <button className="btn btn-secondary" onClick={onClose} disabled={loading}>
        Cancel
      </button>
      <button className="btn btn-danger" onClick={onConfirm} disabled={loading}>
        {loading && <Spinner className="h-4 w-4" />}
        {confirmLabel}
      </button>
    </div>
  </Modal>
);

export const StarRating = ({ value = 0, onChange, size = 'h-6 w-6' }) => (
  <div className="flex gap-1" role={onChange ? 'group' : 'img'} aria-label={`Rating: ${value} out of 5`}>
    {[1, 2, 3, 4, 5].map((n) => {
      const star = <Star className={`${size} ${n <= value ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />;
      return onChange ? (
        <button type="button" key={n} onClick={() => onChange(n)} aria-label={`${n} star${n > 1 ? 's' : ''}`} aria-pressed={n === value} className="min-h-11 min-w-11 rounded focus-visible:outline">
          {star}
        </button>
      ) : (
        <span key={n}>{star}</span>
      );
    })}
  </div>
);

export const Pagination = ({ page, pages, total, onChange }) =>
  pages > 1 || total > 0 ? (
    <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-600">
      <span>{total} result{total === 1 ? '' : 's'}</span>
      <div className="flex items-center gap-2">
        <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </button>
        <span>
          Page {page} of {pages}
        </span>
        <button className="btn btn-secondary btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          Next
        </button>
      </div>
    </div>
  ) : null;

export const useDebounced = (value, delay = 350) => {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay, setV]);
  return v;
};
