import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ErrorBoundary } from './shared/components/ErrorBoundary';
import { MainLayout } from './shared/components/MainLayout';
import { AuthProvider, useAuth, getHomeRouteForRole } from './modules/auth/AuthContext';
import { ProtectedRoute } from './modules/auth/components/ProtectedRoute';
import { LoginPage } from './modules/auth/pages/LoginPage';
import { UsersAdminPage } from './modules/auth/pages/UsersAdminPage';
import { CatalogoPage } from './modules/catalogo/pages/CatalogoPage';
import { PedidosPage } from './modules/pedidos/pages/PedidosPage';
import { CocinaPage } from './modules/pedidos/pages/CocinaPage';
import { ReportesPage } from './modules/reportes/pages/ReportesPage';
import { InsumosPage } from './modules/insumos/pages/InsumosPage';
import { CajaPage } from './modules/caja/pages/CajaPage';

function RootRedirect() {
  const { user, isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;
  return <Navigate to={getHomeRouteForRole(user.rol)} replace />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            {/* Ruta pública */}
            <Route path="/login" element={<LoginPage />} />

            {/* Rutas autenticadas dentro del Layout Principal */}
            <Route element={<ProtectedRoute />}>
              <Route element={<MainLayout />}>
                {/* Caja / POS: admin y cajero */}
                <Route element={<ProtectedRoute allowedRoles={['admin', 'cajero']} />}>
                  <Route path="/pedidos" element={<PedidosPage />} />
                  <Route path="/caja" element={<CajaPage />} />
                </Route>

                {/* Cocina / Comandas: admin, cajero y cocina */}
                <Route element={<ProtectedRoute allowedRoles={['admin', 'cajero', 'cocina']} />}>
                  <Route path="/cocina" element={<CocinaPage />} />
                </Route>

                {/* Catálogo: exclusivo admin */}
                <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                  <Route path="/catalogo" element={<CatalogoPage />} />
                </Route>

                {/* Insumos: control de stock exclusivo admin */}
                <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                  <Route path="/insumos" element={<InsumosPage />} />
                </Route>

                {/* Reportes: exclusivo admin */}
                <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                  <Route path="/reportes" element={<ReportesPage />} />
                </Route>

                {/* Gestión de Personal (Módulo Auth): exclusivo admin */}
                <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                  <Route path="/usuarios" element={<UsersAdminPage />} />
                </Route>
              </Route>
            </Route>

            {/* Redirección por defecto */}
            <Route path="/" element={<RootRedirect />} />
            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
