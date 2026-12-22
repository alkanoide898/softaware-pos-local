import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  LogIn,
  Heart,
  WifiOff,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth, getHomeRouteForRole } from '../AuthContext';
import { BrandMark } from '../../../shared/branding/BrandMark';
import { PukaGaruSticker } from '../../../shared/branding/Mascots';

const BENEFICIOS = [
  { icon: WifiOff, label: '100% local, sin internet' },
  { icon: ShieldCheck, label: 'Datos protegidos' },
  { icon: Heart, label: 'Hecho para tu equipo' },
];

const inputClass =
  'w-full rounded-2xl border-2 border-brand-100 bg-cream-50/70 py-3.5 pl-12 pr-4 text-base font-semibold text-ink-900 outline-none transition placeholder:font-medium placeholder:text-ink-400 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100 disabled:opacity-60';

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
    <div className="relative min-h-screen overflow-hidden bg-cream-100">
      {/* Decoración de fondo (no interfere con la lectura ni con lectores de pantalla) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -left-28 -top-28 h-96 w-96 rounded-full bg-brand-100 opacity-70 blur-3xl" />
        <div className="absolute -bottom-36 -right-24 h-[28rem] w-[28rem] rounded-full bg-blush opacity-80 blur-3xl" />
        <div className="absolute right-[7%] top-[10%] hidden h-24 w-24 rounded-full border-[10px] border-brand-100/80 lg:block" />
        <div className="absolute bottom-[8%] left-[4%] hidden h-16 w-16 rotate-12 rounded-3xl bg-cream-300/70 lg:block" />
        <Heart
          className="absolute left-[5%] top-[22%] hidden h-9 w-9 -rotate-12 text-brand-300 animate-float-soft lg:block"
          fill="currentColor"
        />
        <Heart
          className="absolute right-[4%] top-[42%] hidden h-6 w-6 rotate-12 text-brand-200 animate-float-slow lg:block"
          fill="currentColor"
        />
        <Heart
          className="absolute bottom-[12%] left-[42%] hidden h-5 w-5 -rotate-6 text-brand-200 animate-float-slow xl:block"
          fill="currentColor"
        />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl items-center justify-center px-4 py-6 sm:px-6 sm:py-8 lg:py-10">
        <div className="grid w-full overflow-hidden rounded-[2rem] border-2 border-white bg-white shadow-[0_34px_80px_-38px_rgba(157,21,49,0.55)] lg:grid-cols-[1.05fr_0.95fr]">
          {/* ===== Panel de marca ===== */}
          <section className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-500 via-brand-600 to-brand-800 p-6 text-white sm:p-10">
            <div aria-hidden="true" className="absolute inset-0 bg-halftone opacity-60" />
            <div aria-hidden="true" className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10" />
            <div aria-hidden="true" className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-brand-900/40 blur-2xl" />
            <div aria-hidden="true" className="absolute right-8 top-8 hidden h-14 w-14 rotate-12 rounded-2xl border-4 border-white/20 sm:block" />

            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-white ring-1 ring-white/25 backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5 text-brand-100" aria-hidden="true" />
                Sushi hecho con amor
              </span>
              <h1 className="mt-5 font-display text-4xl font-bold leading-[1.02] sm:text-5xl xl:text-[3.4rem]">
                Puka <span className="text-brand-200">y</span> Garu
                <span className="mt-1 block text-2xl font-semibold tracking-[0.08em] text-brand-100 sm:text-3xl">
                  Sushi
                </span>
              </h1>
              <p className="mt-4 max-w-md text-base font-semibold leading-relaxed text-white/90 sm:text-lg">
                Sushi fresco, atención rápida y puro amor en cada roll.
              </p>
            </div>

            {/* Pegatina ilustrada con las mascotas (visible desde tablet) */}
            <div className="relative my-6 hidden justify-center sm:my-7 sm:flex">
              <div className="relative max-w-[24rem] -rotate-2 rounded-[1.75rem] bg-cream-50 p-2.5 shadow-[0_26px_50px_-22px_rgba(72,8,18,0.7)] ring-4 ring-white/25 transition-transform duration-300 hover:rotate-0">
                <div className="rounded-[1.35rem] border-2 border-dashed border-brand-200 bg-cream-50">
                  <PukaGaruSticker className="h-auto w-full" />
                </div>
                <div className="absolute -bottom-3 right-5 rotate-2 rounded-full bg-ink-900 px-4 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-cream-50 shadow-lg">
                  Puka y Garu <span className="text-brand-300">♥</span>
                </div>
              </div>
            </div>

            <ul className="relative hidden grid-cols-1 gap-2.5 text-sm font-extrabold sm:grid sm:grid-cols-3">
              {BENEFICIOS.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center gap-2 rounded-2xl bg-white/10 px-3 py-2.5 ring-1 ring-white/15 backdrop-blur-sm"
                >
                  <Icon className="h-4 w-4 shrink-0 text-brand-100" aria-hidden="true" />
                  <span className="leading-tight">{label}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* ===== Formulario de ingreso ===== */}
          <section className="flex flex-col justify-center bg-white p-6 sm:p-10 lg:p-12">
            <div className="mx-auto w-full max-w-sm">
              {/* Marca compacta para pantallas pequeñas */}
              <div className="mb-6 flex items-center gap-3 lg:hidden">
                <BrandMark className="h-12 w-12 shrink-0 drop-shadow-[0_6px_10px_rgba(225,29,63,0.28)]" />
                <div>
                  <div className="font-display text-xl font-bold leading-none text-ink-900">
                    Puka y Garu <span className="text-brand-600">Sushi</span>
                  </div>
                  <div className="mt-1.5 text-xs font-extrabold uppercase tracking-wider text-brand-600">
                    POS local
                  </div>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-brand-700">
                <Heart className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" />
                Bienvenido al local
              </span>
              <h2 className="mt-3 text-3xl font-bold text-ink-900">Inicia tu turno</h2>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-ink-500 sm:text-base">
                Ingresa con tu cuenta para abrir caja, tomar pedidos o preparar comandas.
              </p>

              <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
                {errorMsg && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-2xl border-2 border-rose-200 bg-rose-50 p-4 text-sm font-bold text-rose-800"
                  >
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="username" className="mb-1.5 block text-sm font-extrabold text-ink-700">
                    Usuario
                  </label>
                  <div className="relative">
                    <User
                      className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-brand-400"
                      aria-hidden="true"
                    />
                    <input
                      id="username"
                      type="text"
                      autoComplete="username"
                      autoFocus
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Ej: admin, cajero, cocina"
                      disabled={submitting}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className="mb-1.5 block text-sm font-extrabold text-ink-700">
                    Contraseña
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-brand-400"
                      aria-hidden="true"
                    />
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Ingresa tu contraseña"
                      disabled={submitting}
                      className={`${inputClass} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      tabIndex={-1}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-xl p-2 text-ink-500 transition-colors hover:bg-brand-50 hover:text-brand-700"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                <button type="submit" disabled={submitting} className="btn-touch btn-primary w-full py-4 text-lg">
                  <LogIn className="h-5 w-5" aria-hidden="true" />
                  {submitting ? 'Ingresando...' : 'Iniciar Sesión'}
                </button>

                <div className="flex items-center justify-center gap-2 pt-2 text-center text-xs font-bold text-ink-500">
                  <span
                    aria-hidden="true"
                    className="inline-block h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.15)]"
                  />
                  Operación 100% local · Sin dependencia de internet
                </div>
              </form>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
