import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Lock, User, Eye, EyeOff, AlertCircle, LogIn } from 'lucide-react';
import { useAuth, getHomeRouteForRole } from '../AuthContext';

export function LoginPage() {
  const { user, isAuthenticated, isLoading, login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isLoading && isAuthenticated && user) {
    return <Navigate to={getHomeRouteForRole(user.rol)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!username.trim() || !password) {
      setErrorMsg('Ingresa tu nombre de usuario y contraseña.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedUser = await login(username.trim(), password);
      navigate(getHomeRouteForRole(loggedUser.rol), { replace: true });
    } catch (err) {
      setErrorMsg(err.message || 'No fue posible iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
        {/* Cabecera */}
        <div className="bg-slate-900 px-8 py-7 text-center text-white">
          <div className="mx-auto mb-3 w-14 h-14 rounded-2xl bg-brand-600 flex items-center justify-center text-2xl font-black shadow-md">
            S
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Sushi POS Local</h1>
          <p className="text-slate-400 text-sm mt-1">
            Sistema interno de caja, cocina y gestión
          </p>
        </div>

        {/* Formulario con controles táctiles grandes */}
        <form onSubmit={handleSubmit} className="p-7 sm:p-8 space-y-5" noValidate>
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium"
            >
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="username"
              className="block text-sm font-semibold text-slate-700 mb-1.5"
            >
              Usuario
            </label>
            <div className="relative">
              <User className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="username"
                type="text"
                autoComplete="username"
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ej: admin, cajero, cocina"
                disabled={submitting}
                className="w-full pl-11 pr-4 py-3.5 text-base rounded-xl border border-slate-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none transition"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-semibold text-slate-700 mb-1.5"
            >
              Contraseña
            </label>
            <div className="relative">
              <Lock className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ingresa tu contraseña"
                disabled={submitting}
                className="w-full pl-11 pr-12 py-3.5 text-base rounded-xl border border-slate-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                tabIndex={-1}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 text-slate-500 hover:text-slate-700 rounded-lg"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-touch w-full bg-brand-600 hover:bg-brand-700 text-white shadow-md mt-2"
          >
            <LogIn className="w-5 h-5" />
            {submitting ? 'Ingresando...' : 'Iniciar Sesión'}
          </button>

          <div className="pt-2 text-center text-xs text-slate-400">
            Operación 100% local · Sin dependencia de internet
          </div>
        </form>
      </div>
    </div>
  );
}
