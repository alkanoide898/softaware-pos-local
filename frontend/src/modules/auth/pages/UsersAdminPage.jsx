import { useEffect, useState } from 'react';
import {
  UserPlus,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  UserCheck,
  UserX,
  Pencil,
  KeyRound,
} from 'lucide-react';
import * as authService from '../authService';
import { useAuth } from '../AuthContext';
import { EditUserModal } from '../components/EditUserModal';
import { ResetPasswordModal } from '../components/ResetPasswordModal';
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
          <h1 className="text-2xl font-bold text-slate-900">Gestión de Personal y Roles</h1>
          <p className="text-sm text-slate-600">
            Administra las cuentas internas para Caja, Cocina y Administración.
          </p>
        </div>
        <button
          type="button"
          onClick={loadUsers}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-sm font-semibold text-slate-700"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulario Nuevo Usuario */}
        <form
          onSubmit={handleCreateUser}
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4 h-fit"
        >
          <div className="flex items-center gap-2.5 font-bold text-slate-900 text-lg">
            <UserPlus className="w-5 h-5 text-brand-600" />
            Nuevo Usuario
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Nombre Completo
            </label>
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Camila Soto"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-brand-600 outline-none text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Usuario de Ingreso
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ej: camila.caja"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-brand-600 outline-none text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-brand-600 outline-none text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Rol asignado
            </label>
            <select
              value={rol}
              onChange={(e) => setRol(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-brand-600 outline-none text-sm bg-white"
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
            className="btn-touch w-full bg-brand-600 hover:bg-brand-700 text-white text-sm py-3"
          >
            <UserPlus className="w-4 h-4" />
            {creating ? 'Guardando...' : 'Crear Cuenta'}
          </button>
        </form>

        {/* Listado de Usuarios */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 font-bold text-slate-900">
            Cuentas Registradas ({users.length})
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Nombre / Usuario</th>
                  <th className="px-5 py-3">Rol</th>
                  <th className="px-5 py-3">Estado</th>
                  <th className="px-5 py-3">Creado</th>
                  <th className="px-5 py-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/80">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{u.nombre}</div>
                        <div className="text-xs text-slate-500">@{u.username}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-bold uppercase bg-slate-100 text-slate-700">
                          {u.rol}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        {u.activo ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                            <UserCheck className="w-3.5 h-3.5" /> Activo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-200 text-slate-600">
                            <UserX className="w-3.5 h-3.5" /> Inactivo
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {formatDateTimeCL(u.creado_en)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => abrirEdicion(u)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200 transition"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Editar
                          </button>

                          {isSelf ? (
                            <span className="text-xs text-slate-400 italic px-1">Sesión actual</span>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => abrirResetPassword(u)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 transition"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                                Contraseña
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(u)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                  u.activo
                                    ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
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
