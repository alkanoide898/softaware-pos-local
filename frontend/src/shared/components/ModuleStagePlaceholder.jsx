import { CheckCircle2 } from 'lucide-react';
import { formatCLP } from '../utils/formatters';

/**
 * Vista provisional limpia para los módulos de las siguientes etapas del plan.
 */
export function ModuleStagePlaceholder({ title, description, stageLabel }) {
  return (
    <div className="bg-white rounded-2xl border border-brand-100 shadow-sm p-6 sm:p-8">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold mb-4">
        {stageLabel}
      </div>
      <h1 className="text-2xl font-bold text-ink-900 mb-2">{title}</h1>
      <p className="text-ink-600 mb-6 max-w-2xl">{description}</p>

      <div className="bg-cream-100 rounded-xl border border-brand-100 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-sm text-ink-700 font-medium">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          Ruta protegida por JWT y rol verificada correctamente.
        </div>
        <div className="text-xs text-ink-500">
          Formato moneda activo: <strong className="text-ink-800">{formatCLP(12990)}</strong>
        </div>
      </div>
    </div>
  );
}
