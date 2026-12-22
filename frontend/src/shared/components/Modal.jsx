import { useEffect } from 'react';
import { X } from 'lucide-react';

/** Modal genérico y accesible, con botones grandes. Cierra con Escape o clic en el fondo. */
export function Modal({ title, onClose, children, footer }) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[92vh] w-full animate-pop-in flex-col overflow-hidden rounded-t-[2rem] border-2 border-brand-100 bg-white shadow-[0_34px_90px_-24px_rgba(31,18,24,0.55)] sm:max-w-lg sm:rounded-[2rem]"
      >
        <div className="flex items-center justify-between gap-3 border-b-2 border-brand-50 bg-gradient-to-r from-cream-50 to-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="h-6 w-1.5 rounded-full bg-brand-600" />
            <h2 className="text-lg font-bold text-ink-900">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-xl p-2 text-ink-500 transition-colors hover:bg-brand-50 hover:text-brand-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="rounded-b-[2rem] border-t-2 border-brand-50 bg-cream-50 px-5 py-4">{footer}</div>
        )}
      </div>
    </div>
  );
}
