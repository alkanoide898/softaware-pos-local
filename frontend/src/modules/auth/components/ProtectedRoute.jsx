import { Navigate, Outlet, Link } from 'react-router-dom';
import { ShieldAlert, ArrowRight } from 'lucide-react';
import { useAuth, getHomeRouteForRole } from '../AuthContext';

export function ProtectedRoute({ allowedRoles }) {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4">
        <div className="w-10 h-10 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin mb-3" />
        <p className="text-sm font-medium text-slate-600">Verificando sesión local...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && !allowedRoles.includes(user.rol)) {
    const homeRoute = getHomeRouteForRole(user.rol);

    return (
      <div className="max-w-lg mx-auto my-12 bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center">
        <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">Acceso restringido por rol</h2>
        <p className="text-slate-600 text-sm mb-6">
          Tu perfil actual (<strong className="uppercase">{user.rol}</strong>) no tiene permisos
          para abrir esta sección del sistema.
        </p>
        <Link
          to={homeRoute}
          className="btn-touch bg-brand-600 hover:bg-brand-700 text-white w-full"
        >
          Ir a mi pantalla principal
          <ArrowRight className="w-5 h-5" />
        </Link>
      </div>
    );
  }

  return <Outlet />;
}
