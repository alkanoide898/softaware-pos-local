import { AlertCircle, CheckCircle2, X } from 'lucide-react';

/** Mensaje de estado reutilizable (error o éxito). */
export function Alert({ type = 'error', children, onClose }) {
  const isError = type === 'error';
  const Icon = isError ? AlertCircle : CheckCircle2;
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-sm font-bold ${
        isError
          ? 'border-rose-200 bg-rose-50 text-rose-800'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
      }`}
    >
      <Icon
        className={`mt-0.5 h-5 w-5 shrink-0 ${isError ? 'text-rose-600' : 'text-emerald-600'}`}
        aria-hidden="true"
      />
      <span className="flex-1">{children}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar mensaje"
          className="rounded-lg p-0.5 opacity-60 transition-opacity hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
