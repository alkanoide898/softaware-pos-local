import { useState } from 'react';
import { Save } from 'lucide-react';
import { Modal } from '../../../shared/components/Modal';
import { Alert } from '../../../shared/components/Alert';

const ROLE_OPTIONS = [
  { value: 'cajero', label: 'Cajero (Toma de pedidos y caja)' },
  { value: 'cocina', label: 'Cocina (Pantalla de comandas)' },
  { value: 'admin', label: 'Administrador (Acceso total)' },
];

const inputClass =
  'w-full px-4 py-3 text-base rounded-xl border border-slate-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none';

/** Modal de edición de nombre y rol de un usuario interno (solo admin). */
export function EditUserModal({ user, isSelf, onSave, onClose }) {
  const [nombre, setNombre] = useState(user.nombre || '');
  const [rol, setRol] = useState(user.rol || 'cajero');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanNombre = nombre.trim();
    if (cleanNombre.length < 2) {
      setError('El nombre debe tener al menos 2 caracteres.');
      return;
    }
    if (cleanNombre.length > 80) {
      setError('El nombre no puede superar los 80 caracteres.');
      return;
    }

    setSaving(true);
    try {
      await onSave({ nombre: cleanNombre, rol: isSelf ? undefined : rol });
      onClose();
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el usuario.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={`Editar usuario: @${user.username}`} onClose={saving ? () => {} : onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert type="error">{error}</Alert>}

        <div>
          <label htmlFor="edit-user-nombre" className="block text-xs font-semibold text-slate-600 uppercase mb-1">
            Nombre completo
          </label>
          <input
            id="edit-user-nombre"
            type="text"
            maxLength={80}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className={inputClass}
            autoFocus
          />
        </div>

        <div>
          <label htmlFor="edit-user-rol" className="block text-xs font-semibold text-slate-600 uppercase mb-1">
            Rol asignado
          </label>
          <select
            id="edit-user-rol"
            value={rol}
            disabled={isSelf}
            onChange={(e) => setRol(e.target.value)}
            className={`${inputClass} bg-white disabled:bg-slate-100 disabled:text-slate-500`}
          >
            {ROLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {isSelf && (
            <p className="mt-1.5 text-xs text-slate-500">
              No puedes cambiar tu propio rol. Otro administrador debe hacerlo.
            </p>
          )}
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-600">
          El nombre de usuario <strong className="text-slate-800">@{user.username}</strong> no se
          puede modificar. El rol se aplica de inmediato en la sesión activa del usuario.
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="btn-touch bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
          >
            Cancelar
          </button>
          <button type="submit" disabled={saving} className="btn-touch bg-brand-600 hover:bg-brand-700 text-white">
            <Save className="w-5 h-5" />
            {saving ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
