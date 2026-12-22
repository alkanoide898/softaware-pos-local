import { AlertCircle, CheckCircle2, X } from 'lucide-react';

/** Mensaje de estado reutilizable (error o éxito). */
export function Alert({ type = 'error', children, onClose }) {
  const isError = type === 'error';
  const Icon = isError ? AlertCircle : CheckCircle2;
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex items-start gap-3 p-4 rounded-xl border text-sm font-medium ${
        isError
          ? 'bg-rose-50 border-rose-200 text-rose-800'
          : 'bg-emerald-50 border-emerald-200 text-emerald-800'
      }`}
    >
      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${isError ? 'text-rose-600' : 'text-emerald-600'}`} />
      <span className="flex-1">{children}</span>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Cerrar mensaje" className="opacity-60 hover:opacity-100">
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
