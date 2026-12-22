import { useEffect, useState } from 'react';
import {
  UserPlus,
  RefreshCw,
  UserCheck,
  UserX,
  Pencil,
  KeyRound,
} from 'lucide-react';
import * as authService from '../authService';
import { useAuth } from '../AuthContext';
import { EditUserModal } from '../components/EditUserModal';
import { ResetPasswordModal } from '../components/ResetPasswordModal';
import { Alert } from '../../../shared/components/Alert';
import { formatDateTimeCL } from '../../../shared/utils/formatters';

const ROLE_OPTIONS = [
  { value: 'cajero', label: 'Cajero (Toma de pedidos y caja)' },
  { value: 'cocina', label: 'Cocina (Pantalla de comandas)' },
  { value: 'admin', label: 'Administrador (Acceso total)' },
];

export function UsersAdminPage() {
  const { user: currentUser, refreshProfile } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [editingUser, setEditingUser] = useState(null);
  const [resettingUser, setResettingUser] = useState(null);

  // Estado formulario nuevo usuario
  const [nombre, setNombre] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState('cajero');
  const [creating, setCreating] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const list = await authService.listStaffUsers();
      setUsers(list);
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo cargar la lista de usuarios.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setCreating(true);

    try {
      const created = await authService.createStaffUser({
        nombre,
        username,
        password,
        rol,
      });
      setUsers((prev) => [...prev, created]);
      setNombre('');
      setUsername('');
      setPassword('');
      setRol('cajero');
      setSuccessMsg(`Usuario "${created.username}" (${created.rol}) creado correctamente.`);
    } catch (err) {
      setErrorMsg(err.message || 'Error al crear usuario.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (targetUser) => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const updated = await authService.updateStaffUserStatus(
        targetUser.id,
        !targetUser.activo
      );
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setSuccessMsg(
        `Estado de "${updated.username}" actualizado a ${
          updated.activo ? 'Activo' : 'Desactivado'
        }.`
      );
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo cambiar el estado del usuario.');
    }
  };

  const handleUpdateUser = async (payload) => {
    if (!editingUser) return;
    const updated = await authService.updateStaffUser(editingUser.id, payload);
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));

    if (updated.id === currentUser?.id) {
      await refreshProfile();
    }

    setErrorMsg('');
    setSuccessMsg(
      updated.id === currentUser?.id
        ? 'Tu perfil fue actualizado correctamente.'
        : `Usuario "${updated.username}" actualizado correctamente. Si cambió su rol, se aplica de inmediato en su sesión activa.`
    );
  };

  const handleResetPassword = async (nuevaPassword) => {
    if (!resettingUser) return;
    const updated = await authService.resetStaffUserPassword(resettingUser.id, nuevaPassword);
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    setErrorMsg('');
    setSuccessMsg(
      `Contraseña de "${updated.username}" restablecida. Sus sesiones activas fueron cerradas.`
    );
  };

  const abrirEdicion = (targetUser) => {
    setErrorMsg('');
    setSuccessMsg('');
    setEditingUser(targetUser);
  };

  const abrirResetPassword = (targetUser) => {
    setErrorMsg('');
    setSuccessMsg('');
    setResettingUser(targetUser);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-900 sm:text-3xl">Gestión de Personal y Roles</h1>
          <p className="text-sm font-semibold text-ink-500">
            Administra las cuentas internas para Caja, Cocina y Administración.
          </p>
        </div>
        <button
          type="button"
          onClick={loadUsers}
          disabled={loading}
          className="btn-touch btn-ghost"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Actualizar
        </button>
      </div>

      {errorMsg && <Alert type="error">{errorMsg}</Alert>}
      {successMsg && <Alert type="success">{successMsg}</Alert>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[21rem_minmax(0,1fr)]">
        {/* Formulario Nuevo Usuario */}
        <form
          onSubmit={handleCreateUser}
          className="surface h-fit space-y-4 p-6"
        >
          <div className="flex items-center gap-2.5 font-display text-lg font-bold text-ink-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blush text-brand-600">
              <UserPlus className="h-5 w-5" aria-hidden="true" />
            </span>
            Nuevo Usuario
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-ink-600">
              Nombre Completo
            </label>
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Camila Soto"
              className="field !py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-ink-600">
              Usuario de Ingreso
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ej: camila.caja"
              className="field !py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-ink-600">
              Contraseña (mín. 6 caracteres)
            </label>
            <input
              type="password"
              required
              minLength={6}
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="field !py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-ink-600">
              Rol asignado
            </label>
            <select
              value={rol}
              onChange={(e) => setRol(e.target.value)}
              className="field !py-2.5 text-sm"
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="btn-touch btn-primary w-full text-sm"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            {creating ? 'Guardando...' : 'Crear Cuenta'}
          </button>
        </form>

        {/* Listado de Usuarios */}
        <div className="overflow-hidden rounded-3xl border-2 border-brand-100 bg-white shadow-card">
          <div className="border-b-2 border-brand-50 bg-gradient-to-r from-cream-50 to-white px-6 py-4 font-display text-lg font-bold text-ink-900">
            Cuentas Registradas ({users.length})
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-cream-100 text-xs font-extrabold uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-4 py-3">Nombre / Usuario</th>
                  <th className="px-4 py-3">Rol</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Creado</th>
                  <th className="px-4 py-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-brand-50">
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id} className="hover:bg-cream-50/70">
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-ink-900">{u.nombre}</div>
                        <div className="text-xs text-ink-500">@{u.username}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-bold uppercase bg-cream-200 text-ink-700">
                          {u.rol}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {u.activo ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 whitespace-nowrap">
                            <UserCheck className="w-3.5 h-3.5" /> Activo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-brand-100/70 text-ink-600 whitespace-nowrap">
                            <UserX className="w-3.5 h-3.5" /> Inactivo
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-500">
                        {formatDateTimeCL(u.creado_en)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => abrirEdicion(u)}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-brand-100 bg-cream-100 px-2.5 py-1.5 text-xs font-bold text-ink-700 transition hover:bg-brand-50"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Editar
                          </button>

                          {isSelf ? (
                            <span className="whitespace-nowrap px-1 text-xs italic text-ink-400">Sesión actual</span>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => abrirResetPassword(u)}
                                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100"
                              >
                                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                                Contraseña
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(u)}
                                className={`whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                                  u.activo
                                    ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                    : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                              >
                                {u.activo ? 'Desactivar' : 'Activar'}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {editingUser && (
        <EditUserModal
          user={editingUser}
          isSelf={editingUser.id === currentUser?.id}
          onSave={handleUpdateUser}
          onClose={() => setEditingUser(null)}
        />
      )}

      {resettingUser && (
        <ResetPasswordModal
          user={resettingUser}
          onSave={handleResetPassword}
          onClose={() => setResettingUser(null)}
        />
      )}
    </div>
  );
}
