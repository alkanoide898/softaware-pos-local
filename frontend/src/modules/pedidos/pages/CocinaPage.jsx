import { useCallback, useEffect, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import * as pedidosService from '../pedidosService';
import { useAuth } from '../../auth/AuthContext';
import { Alert } from '../../../shared/components/Alert';
import { ComandaCard } from '../components/ComandaCard';
import { BrandMark } from '../../../shared/branding/BrandMark';

const POLL_MS = 7000;

/** Qué botón ve cada rol según el estado del pedido (el servidor vuelve a validarlo). */
const ACCIONES = {
  pendiente: {
    siguiente: 'en_preparacion',
    label: 'Iniciar preparación',
    roles: ['admin', 'cocina'],
    className: 'bg-sky-600 hover:bg-sky-700',
  },
  en_preparacion: {
    siguiente: 'listo',
    label: 'Marcar listo',
    roles: ['admin', 'cocina'],
    className: 'bg-emerald-600 hover:bg-emerald-700',
  },
  listo: {
    siguiente: 'entregado',
    label: 'Marcar entregado',
    roles: ['admin', 'cajero'],
    className: 'bg-ink-900 hover:bg-ink-800',
  },
};

const COLUMNAS = [
  { estado: 'pendiente', titulo: 'Pendientes', header: 'bg-gradient-to-r from-amber-400 to-amber-500' },
  { estado: 'en_preparacion', titulo: 'En preparación', header: 'bg-gradient-to-r from-sky-500 to-sky-600' },
  { estado: 'listo', titulo: 'Listos', header: 'bg-gradient-to-r from-emerald-500 to-emerald-600' },
];

export function CocinaPage() {
  const { user } = useAuth();
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [actionError, setActionError] = useState('');
  const [lastUpdate, setLastUpdate] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [nuevos, setNuevos] = useState(() => new Set());
  const [busyIds, setBusyIds] = useState(() => new Set());

  const inFlight = useRef(false);
  const seenIds = useRef(null); // null = aún no hay primera carga (no marcar todo como "nuevo")

  const load = useCallback(async () => {
    if (inFlight.current) return; // evita solapar consultas si el servidor tarda
    inFlight.current = true;
    try {
      const lista = await pedidosService.listPedidosCocina();
      setPedidos(lista);
      setOffline(false);
      setLastUpdate(new Date());
      setNow(Date.now());

      const ids = new Set(lista.map((p) => p.id));
      if (seenIds.current !== null) {
        setNuevos(new Set([...ids].filter((id) => !seenIds.current.has(id))));
      }
      seenIds.current = ids;
    } catch (_err) {
      setOffline(true); // se conservan los pedidos ya mostrados y se reintenta solo
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const poll = setInterval(() => {
      if (!document.hidden) load();
    }, POLL_MS);
    const tick = setInterval(() => setNow(Date.now()), 30000);
    const onVisible = () => {
      if (!document.hidden) load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  const handleAdvance = async (pedido) => {
    const accion = ACCIONES[pedido.estado];
    if (!accion) return;

    setActionError('');
    setBusyIds((prev) => new Set(prev).add(pedido.id));
    try {
      const updated = await pedidosService.cambiarEstado(pedido.id, accion.siguiente);
      setPedidos((prev) =>
        updated.estado === 'entregado' || updated.estado === 'cancelado'
          ? prev.filter((p) => p.id !== updated.id)
          : prev.map((p) => (p.id === updated.id ? updated : p))
      );
    } catch (err) {
      setActionError(err.message || 'No se pudo cambiar el estado del pedido.');
      load(); // por si el pedido cambió desde otra pantalla
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(pedido.id);
        return next;
      });
    }
  };

  const actionFor = (pedido) => {
    const accion = ACCIONES[pedido.estado];
    return accion && accion.roles.includes(user.rol) ? accion : null;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900 sm:text-3xl">Cocina</h1>
          <p className="text-sm font-semibold text-ink-500">
            {pedidos.filter((p) => p.estado !== 'listo').length} por preparar · se actualiza solo cada{' '}
            {POLL_MS / 1000} s
          </p>
        </div>
        <div className="rounded-full border border-brand-100 bg-white/80 px-3.5 py-1.5 text-xs font-bold text-ink-500 shadow-sm">
          {lastUpdate
            ? `Actualizado ${lastUpdate.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
            : 'Cargando...'}
        </div>
      </div>

      {offline && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 font-bold text-amber-900"
        >
          <WifiOff className="w-6 h-6 shrink-0" />
          Sin conexión con el servidor. Mostrando los últimos pedidos recibidos; reintentando automáticamente...
        </div>
      )}

      {actionError && (
        <Alert type="error" onClose={() => setActionError('')}>
          {actionError}
        </Alert>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 font-extrabold text-ink-500">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
          Cargando comandas...
        </div>
      ) : pedidos.length === 0 ? (
        <div className="rounded-[2rem] border-2 border-dashed border-brand-200 bg-white/70 p-12 text-center sm:p-16">
          <BrandMark className="mx-auto mb-4 h-16 w-16 drop-shadow-[0_10px_18px_rgba(225,29,63,0.25)]" />
          <div className="text-2xl font-bold text-ink-800">No hay pedidos pendientes</div>
          <p className="mt-1 font-semibold text-ink-500">
            Los pedidos nuevos aparecerán aquí automáticamente.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          {COLUMNAS.map((col) => {
            const delColumna = pedidos.filter((p) => p.estado === col.estado);
            return (
              <section key={col.estado} aria-label={col.titulo} className="space-y-3">
                <h2
                  className={`flex items-center justify-between rounded-2xl px-4 py-3 text-lg font-bold text-white shadow-sm ${col.header}`}
                >
                  {col.titulo}
                  <span className="flex h-8 min-w-[2rem] items-center justify-center rounded-full bg-white/25 px-2 text-base">
                    {delColumna.length}
                  </span>
                </h2>
                {delColumna.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-brand-100 bg-white/50 py-8 text-center font-bold text-ink-400">
                    Sin pedidos
                  </div>
                ) : (
                  delColumna.map((p) => (
                    <ComandaCard
                      key={p.id}
                      pedido={p}
                      now={now}
                      isNew={nuevos.has(p.id)}
                      action={actionFor(p)}
                      busy={busyIds.has(p.id)}
                      onAdvance={handleAdvance}
                    />
                  ))
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
