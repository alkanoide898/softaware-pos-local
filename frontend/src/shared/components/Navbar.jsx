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
import { BrandMark } from '../branding/BrandMark';

const ROLE_LABELS = {
  admin: { text: 'Administrador', badge: 'bg-brand-50 text-brand-700 border-brand-200' },
  cajero: { text: 'Cajero / POS', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  cocina: { text: 'Cocina', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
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
    badge: 'bg-cream-100 text-ink-700 border-brand-100',
  };

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(user.rol));
  const inicialUsuario = (user.nombre || '?').trim().charAt(0).toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-30 border-b-2 border-brand-100/80 bg-cream-50/90 shadow-[0_12px_30px_-24px_rgba(157,21,49,0.55)] backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-3 sm:px-6">
          <div className="flex items-center justify-between gap-3 py-2.5">
            {/* Marca del local */}
            <div className="flex min-w-0 items-center gap-3">
              <BrandMark className="h-11 w-11 shrink-0 drop-shadow-[0_6px_10px_rgba(225,29,63,0.28)]" />
              <div className="min-w-0">
                <div className="whitespace-nowrap font-display text-base font-bold leading-none tracking-tight text-ink-900 sm:text-lg">
                  Puka <span className="text-brand-600">y</span> Garu{' '}
                  <span className="text-brand-600">Sushi</span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-bold text-ink-500">
                  <span
                    aria-hidden="true"
                    className="inline-block h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-emerald-500/20"
                  />
                  Modo local · sin internet
                </div>
              </div>
            </div>

            {/* Identidad de usuario y cierre de sesión rápido */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <div className="hidden items-center gap-2.5 sm:flex">
                <div
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 font-display text-sm font-bold text-brand-700 shadow-sm ring-2 ring-white"
                >
                  {inicialUsuario}
                </div>
                <div className="text-right">
                  <div className="max-w-[10rem] truncate text-sm font-extrabold leading-tight text-ink-900">
                    {user.nombre}
                  </div>
                  <span
                    className={`mt-0.5 inline-block rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${roleMeta.badge}`}
                  >
                    {roleMeta.text}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowPasswordModal(true)}
                title="Cambiar mi contraseña"
                aria-label="Cambiar mi contraseña"
                className="inline-flex items-center gap-2 rounded-2xl border-2 border-brand-100 bg-white px-3 py-2.5 text-sm font-extrabold text-ink-700 transition-all hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700 active:scale-[0.97] sm:px-4"
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                <span className="hidden md:inline">Mi contraseña</span>
              </button>

              <button
                type="button"
                onClick={logout}
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
                className="inline-flex items-center gap-2 rounded-2xl border-2 border-brand-100 bg-white px-3 py-2.5 text-sm font-extrabold text-ink-700 transition-all hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 active:scale-[0.97] sm:px-4"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden md:inline">Salir</span>
              </button>
            </div>
          </div>

          {/* Navegación principal con botones grandes táctiles */}
          <nav
            aria-label="Navegación principal"
            className="flex items-center gap-1.5 overflow-x-auto pb-2.5"
          >
            {visibleItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 whitespace-nowrap rounded-2xl px-4 py-2.5 text-sm font-extrabold transition-all duration-150 active:scale-[0.97] ${
                      isActive
                        ? 'bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-[0_10px_18px_-10px_rgba(225,29,63,0.8)]'
                        : 'text-ink-700 hover:bg-brand-50 hover:text-brand-700'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                  {item.to === '/insumos' && alertasStock > 0 && (
                    <span
                      aria-label={`${alertasStock} insumos con stock bajo`}
                      title={`${alertasStock} insumos con stock bajo`}
                      className="ml-0.5 flex h-5 min-w-[1.35rem] items-center justify-center rounded-full bg-ink-900 px-1.5 text-[11px] font-extrabold text-cream-50 shadow-sm ring-2 ring-white/70"
                    >
                      {alertasStock > 99 ? '99+' : alertasStock}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </header>

      {showPasswordModal && <ChangePasswordModal onClose={() => setShowPasswordModal(false)} />}
    </>
  );
}
