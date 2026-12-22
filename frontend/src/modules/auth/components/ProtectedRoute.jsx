import { Navigate, Outlet, Link } from 'react-router-dom';
import { ShieldAlert, ArrowRight } from 'lucide-react';
import { useAuth, getHomeRouteForRole } from '../AuthContext';
import { BrandMark } from '../../../shared/branding/BrandMark';

export function ProtectedRoute({ allowedRoles }) {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-4">
        <BrandMark className="mb-4 h-16 w-16 animate-heart-beat drop-shadow-[0_10px_18px_rgba(225,29,63,0.3)]" />
        <div className="mb-3 h-10 w-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
        <p className="text-sm font-extrabold text-ink-500">Verificando sesión local...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && !allowedRoles.includes(user.rol)) {
    const homeRoute = getHomeRouteForRole(user.rol);

    return (
      <div className="mx-auto my-12 max-w-lg animate-pop-in rounded-[2rem] border-2 border-brand-100 bg-white p-8 text-center shadow-card">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 shadow-sm">
          <ShieldAlert className="h-8 w-8" aria-hidden="true" />
        </div>
        <h2 className="mb-2 text-2xl font-bold text-ink-900">Acceso restringido por rol</h2>
        <p className="mb-6 text-sm font-medium leading-relaxed text-ink-600">
          Tu perfil actual (<strong className="uppercase text-ink-800">{user.rol}</strong>) no tiene
          permisos para abrir esta sección del sistema.
        </p>
        <Link to={homeRoute} className="btn-touch btn-primary w-full">
          Ir a mi pantalla principal
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return <Outlet />;
}
