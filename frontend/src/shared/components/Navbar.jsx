import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  ShoppingBag,
  ChefHat,
  UtensilsCrossed,
  Package,
  BarChart3,
  Users,
  Wallet,
  LogOut,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '../../modules/auth/AuthContext';
import { ChangePasswordModal } from '../../modules/auth/components/ChangePasswordModal';
import { listAlertas, INSUMOS_ALERTAS_EVENT } from '../../modules/insumos/insumosService';

const ROLE_LABELS = {
  admin: { text: 'Administrador', badge: 'bg-rose-100 text-rose-800 border-rose-200' },
  cajero: { text: 'Cajero / POS', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  cocina: { text: 'Cocina', badge: 'bg-amber-100 text-amber-800 border-amber-200' },
};

const NAV_ITEMS = [
  {
    to: '/pedidos',
    label: 'Caja / POS',
    icon: ShoppingBag,
    roles: ['admin', 'cajero'],
  },
  {
    to: '/caja',
    label: 'Caja',
    icon: Wallet,
    roles: ['admin', 'cajero'],
  },
  {
    to: '/cocina',
    label: 'Cocina',
    icon: ChefHat,
    roles: ['admin', 'cajero', 'cocina'],
  },
  {
    to: '/catalogo',
    label: 'Catálogo',
    icon: UtensilsCrossed,
    roles: ['admin'],
  },
  {
    to: '/insumos',
    label: 'Insumos',
    icon: Package,
    roles: ['admin'],
  },
  {
    to: '/reportes',
    label: 'Reportes',
    icon: BarChart3,
    roles: ['admin'],
  },
  {
    to: '/usuarios',
    label: 'Personal',
    icon: Users,
    roles: ['admin'],
  },
];

export function Navbar() {
  const { user, logout } = useAuth();
  const esAdmin = user?.rol === 'admin';
  const [alertasStock, setAlertasStock] = useState(0);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  // Badge de insumos con stock bajo: solo para admin
  useEffect(() => {
    if (!esAdmin) {
      setAlertasStock(0);
      return undefined;
    }

    let cancelled = false;
    const cargarAlertas = async () => {
      try {
        const data = await listAlertas();
        if (!cancelled) setAlertasStock(data.total || 0);
      } catch (_err) {
        // Silencioso: no interrumpir la navegación si falla el contador de alertas
      }
    };
    const onAlertasActualizadas = (e) => {
      if (typeof e?.detail?.total === 'number') {
        setAlertasStock(e.detail.total);
      } else {
        cargarAlertas();
      }
    };

    cargarAlertas();
    const timer = setInterval(() => {
      if (!document.hidden) cargarAlertas();
    }, 30000);
    window.addEventListener(INSUMOS_ALERTAS_EVENT, onAlertasActualizadas);

    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener(INSUMOS_ALERTAS_EVENT, onAlertasActualizadas);
    };
  }, [esAdmin]);

  if (!user) return null;

  const roleMeta = ROLE_LABELS[user.rol] || {
    text: user.rol,
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(user.rol));

  return (
    <>
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 py-2.5">
            {/* Marca del Local */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-600 text-white font-black text-lg flex items-center justify-center shadow-sm">
                S
              </div>
              <div>
                <div className="font-bold text-slate-900 leading-tight">Sushi POS Local</div>
                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
                  Modo Local Sin Internet
                </div>
              </div>
            </div>

            {/* Navegación principal con botones grandes táctiles */}
            <nav className="flex items-center gap-1.5 overflow-x-auto py-1 order-3 w-full lg:order-2 lg:w-auto">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
                        isActive
                          ? 'bg-brand-600 text-white shadow-sm'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                    {item.to === '/insumos' && alertasStock > 0 && (
                      <span
                        aria-label={`${alertasStock} insumos con stock bajo`}
                        title={`${alertasStock} insumos con stock bajo`}
                        className="ml-0.5 min-w-[1.35rem] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[11px] font-extrabold flex items-center justify-center shadow-sm"
                      >
                        {alertasStock > 99 ? '99+' : alertasStock}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </nav>

            {/* Identidad de usuario y cierre de sesión rápido */}
            <div className="flex items-center gap-2 sm:gap-3 order-2 lg:order-3">
              <div className="text-right hidden sm:block">
                <div className="text-sm font-semibold text-slate-900 leading-tight">
                  {user.nombre}
                </div>
                <span
                  className={`inline-block mt-0.5 px-2 py-0.5 text-[11px] font-bold rounded-md border ${roleMeta.badge}`}
                >
                  {roleMeta.text}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowPasswordModal(true)}
                title="Cambiar mi contraseña"
                aria-label="Cambiar mi contraseña"
                className="inline-flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-brand-50 hover:text-brand-700 border border-slate-200 transition-colors active:scale-[0.98]"
              >
                <KeyRound className="w-4 h-4" />
                <span className="hidden md:inline">Mi contraseña</span>
              </button>

              <button
                type="button"
                onClick={logout}
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
                className="inline-flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 border border-slate-200 transition-colors active:scale-[0.98]"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden md:inline">Salir</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {showPasswordModal && <ChangePasswordModal onClose={() => setShowPasswordModal(false)} />}
    </>
  );
}
