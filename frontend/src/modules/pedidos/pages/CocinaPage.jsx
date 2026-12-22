import { useCallback, useEffect, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import * as pedidosService from '../pedidosService';
import { useAuth } from '../../auth/AuthContext';
import { Alert } from '../../../shared/components/Alert';
import { ComandaCard } from '../components/ComandaCard';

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
    className: 'bg-slate-800 hover:bg-slate-900',
  },
};

const COLUMNAS = [
  { estado: 'pendiente', titulo: 'Pendientes', header: 'bg-amber-500' },
  { estado: 'en_preparacion', titulo: 'En preparación', header: 'bg-sky-600' },
  { estado: 'listo', titulo: 'Listos', header: 'bg-emerald-600' },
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
          <h1 className="text-2xl font-bold text-slate-900">Cocina</h1>
          <p className="text-sm text-slate-600">
            {pedidos.filter((p) => p.estado !== 'listo').length} por preparar · se actualiza solo cada{' '}
            {POLL_MS / 1000} s
          </p>
        </div>
        <div className="text-sm text-slate-500">
          {lastUpdate
            ? `Actualizado ${lastUpdate.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
            : 'Cargando...'}
        </div>
      </div>

      {offline && (
        <div
          role="alert"
          className="flex items-center gap-3 p-4 rounded-xl bg-amber-50 border-2 border-amber-300 text-amber-900 font-bold"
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
        <div className="py-16 text-center text-slate-500">Cargando comandas...</div>
      ) : pedidos.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-16 text-center">
          <div className="text-2xl font-bold text-slate-700">No hay pedidos pendientes</div>
          <p className="text-slate-500 mt-1">Los pedidos nuevos aparecerán aquí automáticamente.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          {COLUMNAS.map((col) => {
            const delColumna = pedidos.filter((p) => p.estado === col.estado);
            return (
              <section key={col.estado} aria-label={col.titulo} className="space-y-3">
                <h2
                  className={`flex items-center justify-between px-4 py-3 rounded-xl text-white text-lg font-extrabold ${col.header}`}
                >
                  {col.titulo}
                  <span className="min-w-[2rem] h-8 px-2 rounded-full bg-white/25 text-base flex items-center justify-center">
                    {delColumna.length}
                  </span>
                </h2>
                {delColumna.length === 0 ? (
                  <div className="text-center text-slate-400 py-8 border-2 border-dashed border-slate-200 rounded-2xl">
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
