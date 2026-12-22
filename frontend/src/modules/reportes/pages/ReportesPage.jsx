import { useCallback, useEffect, useRef, useState } from 'react';
import * as reportesService from '../reportesService';
import { Alert } from '../../../shared/components/Alert';
import { getPresets, validarRango } from '../rangos';
import { ReportesToolbar } from '../components/ReportesToolbar';
import { ResumenTab } from '../components/ResumenTab';
import { ProductosExtrasTab } from '../components/ProductosExtrasTab';
import { OperacionTab } from '../components/OperacionTab';
import { RespaldosExportarTab } from '../components/RespaldosExportarTab';
import { LoadingBlock } from '../components/ui';

/**
 * Carga perezosa por pestaña: solo consulta cuando la pestaña está activa y el rango/recarga
 * cambió desde la última carga exitosa de esa pestaña.
 */
function useTabData(fetcher, { desde, hasta }, nonce, enabled) {
  const [state, setState] = useState({ data: null, loading: false, error: '' });
  const loadedKey = useRef(null);
  const key = `${desde}|${hasta}|${nonce}`;

  useEffect(() => {
    if (!enabled || loadedKey.current === key) return undefined;
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: '' }));
    fetcher({ desde, hasta })
      .then((data) => {
        if (cancelled) return;
        loadedKey.current = key;
        setState({ data, loading: false, error: '' });
      })
      .catch((err) => {
        if (cancelled) return;
        setState({ data: null, loading: false, error: err.message || 'No se pudieron cargar los datos.' });
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, key, fetcher, desde, hasta]);

  return state;
}

const fetchProductos = (r) => reportesService.getProductosExtras({ ...r, limite: 15 });

function TabContent({ state, children }) {
  if (state.error) return <Alert type="error">{state.error}</Alert>;
  if (!state.data) return <LoadingBlock />;
  return <div className={state.loading ? 'opacity-60 transition-opacity' : ''}>{children(state.data)}</div>;
}

export function ReportesPage() {
  const [rango, setRango] = useState(() => {
    const hoy = getPresets()[0];
    return { desde: hoy.desde, hasta: hoy.hasta };
  });
  const [tab, setTab] = useState('resumen');
  const [nonce, setNonce] = useState(0);
  const [navbarHeight, setNavbarHeight] = useState(0);

  const rangoError = validarRango(rango);
  const rangoOk = !rangoError;

  const dashboard = useTabData(reportesService.getDashboard, rango, nonce, tab === 'resumen' && rangoOk);
  const productos = useTabData(fetchProductos, rango, nonce, tab === 'productos' && rangoOk);
  const operacion = useTabData(reportesService.getOperacion, rango, nonce, tab === 'operacion' && rangoOk);

  // La barra fija se ancla justo debajo del Navbar, cuya altura varía según el ancho de pantalla
  useEffect(() => {
    const header = document.querySelector('header');
    if (!header) return undefined;
    const medir = () => setNavbarHeight(header.getBoundingClientRect().height);
    medir();
    const observer = new ResizeObserver(medir);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  // Respaldos
  const [backups, setBackups] = useState([]);
  const [loadingBackups, setLoadingBackups] = useState(true);
  const [creandoBackup, setCreandoBackup] = useState(false);
  const [descargando, setDescargando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const cargarBackups = useCallback(async () => {
    setLoadingBackups(true);
    try {
      setBackups((await reportesService.listBackups()) || []);
    } catch (err) {
      setErrorMsg(err.message || 'No se pudieron cargar los respaldos.');
    } finally {
      setLoadingBackups(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'respaldos') cargarBackups();
  }, [tab, cargarBackups]);

  const handleCrearBackup = async () => {
    setCreandoBackup(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const backup = await reportesService.createBackup();
      setBackups((await reportesService.listBackups()) || []);
      setSuccessMsg(`Respaldo "${backup.nombre}" creado correctamente.`);
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo crear el respaldo.');
    } finally {
      setCreandoBackup(false);
    }
  };

  const handleDescargarCsv = async () => {
    setDescargando(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await reportesService.descargarCsv(rango);
      setSuccessMsg('Descarga de reporte-ventas.csv iniciada.');
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo descargar el CSV.');
    } finally {
      setDescargando(false);
    }
  };

  const recargar = () => {
    setNonce((n) => n + 1);
    if (tab === 'respaldos') cargarBackups();
  };

  const cambiarTab = (id) => {
    setErrorMsg('');
    setSuccessMsg('');
    setTab(id);
  };

  const cargandoTab =
    (tab === 'resumen' && dashboard.loading) ||
    (tab === 'productos' && productos.loading) ||
    (tab === 'operacion' && operacion.loading) ||
    (tab === 'respaldos' && loadingBackups);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-ink-900 sm:text-3xl">Tablero de Decisiones</h1>
        <p className="text-sm font-semibold text-ink-500">Ventas, productos, caja e insumos del periodo seleccionado.</p>
      </div>

      <ReportesToolbar
        rango={rango}
        onRangoChange={setRango}
        rangoError={rangoError}
        onRecargar={recargar}
        loading={cargandoTab}
        tab={tab}
        onTabChange={cambiarTab}
        top={navbarHeight}
      />

      <div id="reportes-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="space-y-4">
        {errorMsg && <Alert type="error" onClose={() => setErrorMsg('')}>{errorMsg}</Alert>}
        {successMsg && <Alert type="success" onClose={() => setSuccessMsg('')}>{successMsg}</Alert>}

        {tab === 'resumen' && (rangoOk ? <TabContent state={dashboard}>{(d) => <ResumenTab data={d} />}</TabContent> : null)}
        {tab === 'productos' &&
          (rangoOk ? <TabContent state={productos}>{(d) => <ProductosExtrasTab data={d} />}</TabContent> : null)}
        {tab === 'operacion' &&
          (rangoOk ? <TabContent state={operacion}>{(d) => <OperacionTab data={d} />}</TabContent> : null)}
        {tab === 'respaldos' && (
          <RespaldosExportarTab
            rango={rango}
            rangoError={rangoError}
            descargando={descargando}
            onDescargarCsv={handleDescargarCsv}
            backups={backups}
            loadingBackups={loadingBackups}
            creandoBackup={creandoBackup}
            onCrearBackup={handleCrearBackup}
            onRefreshBackups={cargarBackups}
          />
        )}
      </div>
    </div>
  );
}
