import { useCallback, useEffect, useState } from 'react';
import { ArrowLeftRight, Lock, Unlock, RefreshCw } from 'lucide-react';
import * as cajaService from '../cajaService';
import { useAuth } from '../../auth/AuthContext';
import { Alert } from '../../../shared/components/Alert';
import { formatCLP, formatDateTimeCL } from '../../../shared/utils/formatters';
import { MovimientoCajaModal } from '../components/MovimientoCajaModal';
import { CerrarCajaModal } from '../components/CerrarCajaModal';

const inputClass =
  'w-full rounded-2xl border-2 border-brand-100 bg-cream-50/60 px-4 py-3 text-base font-semibold text-ink-900 outline-none transition placeholder:font-medium placeholder:text-ink-400 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100';

function StatCard({ label, value, tone = 'text-ink-900' }) {
  return (
    <div className="rounded-3xl border-2 border-brand-100 bg-white p-4 shadow-card">
      <div className="text-xs font-extrabold uppercase tracking-wide text-ink-500">{label}</div>
      <div className={`mt-1 font-display text-2xl font-bold tabular-nums sm:text-3xl ${tone}`}>
        {formatCLP(value)}
      </div>
    </div>
  );
}

function AbrirCajaForm({ onOpened }) {
  const [monto, setMonto] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const n = Number(monto);
    if (monto.trim() === '' || !Number.isInteger(n) || n < 0) {
      setError('El monto inicial debe ser un número entero mayor o igual a 0.');
      return;
    }
    setSaving(true);
    try {
      const turno = await cajaService.abrirCaja({ monto_inicial: n });
      onOpened(turno);
    } catch (err) {
      setError(err.message || 'No se pudo abrir la caja.');
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="max-w-md space-y-4 rounded-[2rem] border-2 border-brand-100 bg-white p-5 shadow-card sm:p-6"
    >
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blush text-brand-600">
          <Unlock className="h-5 w-5" aria-hidden="true" />
        </span>
        <h2 className="text-xl font-bold text-ink-900">No hay un turno abierto</h2>
      </div>
      {error && <Alert type="error">{error}</Alert>}
      <div>
        <label htmlFor="caja-monto-inicial" className="mb-1.5 block text-sm font-extrabold text-ink-700">
          Monto inicial (CLP)
        </label>
        <input
          id="caja-monto-inicial"
          type="number"
          inputMode="numeric"
          min="0"
          step="1"
          autoFocus
          value={monto}
          onChange={(e) => setMonto(e.target.value)}
          placeholder="Efectivo con el que inicia la caja"
          className={inputClass}
        />
      </div>
      <button
        type="submit"
        disabled={saving}
        className="btn-touch btn-primary w-full"
      >
        <Unlock className="h-5 w-5" aria-hidden="true" />
        {saving ? 'Abriendo...' : 'Abrir caja'}
      </button>
    </form>
  );
}

function HistorialTable({ turnos }) {
  if (turnos.length === 0) {
    return <p className="text-sm font-semibold text-ink-500">Aún no hay turnos cerrados.</p>;
  }
  return (
    <div className="overflow-x-auto rounded-3xl border-2 border-brand-100 bg-white shadow-card">
      <table className="w-full text-sm">
        <thead className="bg-cream-100 text-left text-xs font-extrabold uppercase tracking-wide text-ink-500">
          <tr>
            <th className="px-3 py-2.5">Apertura</th>
            <th className="px-3 py-2.5">Cierre</th>
            <th className="px-3 py-2.5 text-right">Inicial</th>
            <th className="px-3 py-2.5 text-right">Ventas</th>
            <th className="px-3 py-2.5 text-right">Ingresos</th>
            <th className="px-3 py-2.5 text-right">Egresos</th>
            <th className="px-3 py-2.5 text-right">Esperado</th>
            <th className="px-3 py-2.5 text-right">Contado</th>
            <th className="px-3 py-2.5 text-right">Diferencia</th>
            <th className="px-3 py-2.5">Obs.</th>
          </tr>
        </thead>
        <tbody className="divide-y-2 divide-brand-50 font-semibold tabular-nums text-ink-700">
          {turnos.map((t) => (
            <tr key={t.id}>
              <td className="px-3 py-2.5 whitespace-nowrap">{formatDateTimeCL(t.abierto_en)}</td>
              <td className="px-3 py-2.5 whitespace-nowrap">{formatDateTimeCL(t.cerrado_en)}</td>
              <td className="px-3 py-2.5 text-right">{formatCLP(t.monto_inicial)}</td>
              <td className="px-3 py-2.5 text-right">{formatCLP(t.total_ventas_efectivo)}</td>
              <td className="px-3 py-2.5 text-right">{formatCLP(t.total_ingresos)}</td>
              <td className="px-3 py-2.5 text-right">{formatCLP(t.total_egresos)}</td>
              <td className="px-3 py-2.5 text-right">{formatCLP(t.efectivo_esperado)}</td>
              <td className="px-3 py-2.5 text-right">{formatCLP(t.efectivo_contado)}</td>
              <td
                className={`px-3 py-2.5 text-right font-bold ${
                  t.diferencia === 0 ? 'text-emerald-700' : t.diferencia > 0 ? 'text-sky-700' : 'text-rose-700'
                }`}
              >
                {t.diferencia > 0 ? '+' : ''}
                {formatCLP(t.diferencia)}
              </td>
              <td className="max-w-[14rem] truncate px-3 py-2.5 text-ink-500" title={t.observaciones}>
                {t.observaciones || '-'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CajaPage() {
  const { user } = useAuth();
  const esAdmin = user?.rol === 'admin';

  const [turno, setTurno] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [modal, setModal] = useState(null); // 'movimiento' | 'cerrar' | null

  const cargar = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      try {
        const actual = await cajaService.getTurnoActual();
        setTurno(actual);
        if (esAdmin) setHistorial(await cajaService.listHistorial({ limit: 30 }));
        setError('');
      } catch (err) {
        setError(err.message || 'No se pudo cargar el estado de la caja.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [esAdmin]
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  // Refresco periódico: las ventas en efectivo entran desde otras pantallas
  useEffect(() => {
    if (!turno || modal) return undefined;
    const timer = setInterval(() => {
      if (!document.hidden) cargar({ silent: true });
    }, 15000);
    return () => clearInterval(timer);
  }, [turno, modal, cargar]);

  const handleOpened = (nuevo) => {
    setTurno(nuevo);
    setAviso('Turno de caja abierto.');
  };

  const handleMovimiento = async (datos) => {
    const { turno: actualizado } = await cajaService.registrarMovimiento(datos);
    setTurno(actualizado);
    setModal(null);
    setAviso('Movimiento registrado.');
  };

  const handleCerrar = async (datos) => {
    const cerrado = await cajaService.cerrarCaja(datos);
    setModal(null);
    setAviso(
      cerrado.diferencia === 0
        ? 'Caja cerrada y cuadrada.'
        : `Caja cerrada con diferencia de ${formatCLP(cerrado.diferencia)}.`
    );
    await cargar({ silent: true });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900 sm:text-3xl">Caja</h1>
          {turno && (
            <p className="text-sm font-semibold text-ink-500">
              Turno abierto desde {formatDateTimeCL(turno.abierto_en)}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => cargar({ silent: true })}
          className="btn-touch btn-ghost"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Actualizar
        </button>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {aviso && <Alert type="success">{aviso}</Alert>}

      {loading ? (
        <p className="font-bold text-ink-500">Cargando caja...</p>
      ) : !turno ? (
        <AbrirCajaForm onOpened={handleOpened} />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard label="Monto inicial" value={turno.monto_inicial} />
            <StatCard label="Ventas en efectivo" value={turno.total_ventas_efectivo} tone="text-emerald-700" />
            <StatCard label="Ingresos" value={turno.total_ingresos} tone="text-emerald-700" />
            <StatCard label="Egresos" value={turno.total_egresos} tone="text-rose-700" />
          </div>

          <div className="relative flex flex-wrap items-baseline justify-between gap-3 overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-500 via-brand-600 to-brand-800 p-5 text-white shadow-pop sm:p-6">
            <div aria-hidden="true" className="absolute inset-0 bg-halftone opacity-60" />
            <span className="relative text-lg font-extrabold">Efectivo esperado</span>
            <span className="relative font-display text-4xl font-bold tabular-nums">
              {formatCLP(turno.efectivo_esperado)}
            </span>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setModal('movimiento')}
              className="btn-touch btn-ghost"
            >
              <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
              Registrar movimiento
            </button>
            <button
              type="button"
              onClick={() => setModal('cerrar')}
              className="btn-touch bg-ink-900 text-white hover:bg-ink-800"
            >
              <Lock className="h-5 w-5" aria-hidden="true" />
              Cerrar caja
            </button>
          </div>
        </>
      )}

      {esAdmin && !loading && (
        <section className="space-y-3 pt-2">
          <h2 className="text-xl font-bold text-ink-900">Historial de turnos cerrados</h2>
          <HistorialTable turnos={historial} />
        </section>
      )}

      {modal === 'movimiento' && turno && (
        <MovimientoCajaModal onSave={handleMovimiento} onClose={() => setModal(null)} />
      )}
      {modal === 'cerrar' && turno && (
        <CerrarCajaModal turno={turno} onSave={handleCerrar} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
