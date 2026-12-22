import { useCallback, useEffect, useState } from 'react';
import { ArrowLeftRight, Lock, Unlock, RefreshCw } from 'lucide-react';
import * as cajaService from '../cajaService';
import { useAuth } from '../../auth/AuthContext';
import { Alert } from '../../../shared/components/Alert';
import { formatCLP, formatDateTimeCL } from '../../../shared/utils/formatters';
import { MovimientoCajaModal } from '../components/MovimientoCajaModal';
import { CerrarCajaModal } from '../components/CerrarCajaModal';

const inputClass =
  'w-full px-4 py-3 text-base rounded-xl border border-slate-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none';

function StatCard({ label, value, tone = 'text-slate-900' }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
      <div className="text-sm font-semibold text-slate-500">{label}</div>
      <div className={`text-2xl font-extrabold tabular-nums mt-1 ${tone}`}>{formatCLP(value)}</div>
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
      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4 max-w-md"
    >
      <h2 className="text-lg font-bold text-slate-900">No hay un turno abierto</h2>
      {error && <Alert type="error">{error}</Alert>}
      <div>
        <label htmlFor="caja-monto-inicial" className="block text-sm font-semibold text-slate-700 mb-1.5">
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
        className="btn-touch w-full bg-brand-600 hover:bg-brand-700 text-white"
      >
        <Unlock className="w-5 h-5" />
        {saving ? 'Abriendo...' : 'Abrir caja'}
      </button>
    </form>
  );
}

function HistorialTable({ turnos }) {
  if (turnos.length === 0) {
    return <p className="text-slate-500 text-sm">Aún no hay turnos cerrados.</p>;
  }
  return (
    <div className="overflow-x-auto bg-white rounded-2xl border border-slate-200 shadow-sm">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-slate-600 text-left">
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
        <tbody className="divide-y divide-slate-100 tabular-nums">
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
              <td className="px-3 py-2.5 text-slate-600 max-w-[14rem] truncate" title={t.observaciones}>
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
          <h1 className="text-2xl font-extrabold text-slate-900">Caja</h1>
          {turno && (
            <p className="text-sm text-slate-500">Turno abierto desde {formatDateTimeCL(turno.abierto_en)}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => cargar({ silent: true })}
          className="btn-touch bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
        >
          <RefreshCw className="w-4 h-4" />
          Actualizar
        </button>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {aviso && <Alert type="success">{aviso}</Alert>}

      {loading ? (
        <p className="text-slate-500">Cargando caja...</p>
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

          <div className="rounded-2xl bg-brand-600 text-white p-5 shadow-md flex flex-wrap items-baseline justify-between gap-3">
            <span className="text-lg font-bold">Efectivo esperado</span>
            <span className="text-4xl font-extrabold tabular-nums">{formatCLP(turno.efectivo_esperado)}</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => setModal('movimiento')}
              className="btn-touch bg-white border border-slate-300 text-slate-800 hover:bg-slate-100"
            >
              <ArrowLeftRight className="w-5 h-5" />
              Registrar movimiento
            </button>
            <button
              type="button"
              onClick={() => setModal('cerrar')}
              className="btn-touch bg-slate-900 hover:bg-slate-800 text-white"
            >
              <Lock className="w-5 h-5" />
              Cerrar caja
            </button>
          </div>
        </>
      )}

      {esAdmin && !loading && (
        <section className="space-y-3 pt-2">
          <h2 className="text-lg font-bold text-slate-900">Historial de turnos cerrados</h2>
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
