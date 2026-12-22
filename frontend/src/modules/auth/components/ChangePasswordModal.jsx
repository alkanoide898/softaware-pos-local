import { useState } from 'react';
import { KeyRound, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { Modal } from '../../../shared/components/Modal';
import { Alert } from '../../../shared/components/Alert';
import { useAuth } from '../AuthContext';

const inputClass =
  'w-full px-4 py-3 text-base rounded-xl border border-slate-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none';

/** Modal para que cualquier usuario autenticado cambie su propia contraseña. */
export function ChangePasswordModal({ onClose }) {
  const { changePassword } = useAuth();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!actual || !nueva || !confirmar) {
      setError('Completa todos los campos.');
      return;
    }
    if (nueva.length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (nueva.length > 72) {
      setError('La nueva contraseña no puede superar los 72 caracteres.');
      return;
    }
    if (nueva !== confirmar) {
      setError('La confirmación no coincide con la nueva contraseña.');
      return;
    }
    if (nueva === actual) {
      setError('La nueva contraseña debe ser distinta a la actual.');
      return;
    }

    setSaving(true);
    try {
      await changePassword(actual, nueva);
      setActual('');
      setNueva('');
      setConfirmar('');
      setDone(true);
    } catch (err) {
      setError(err.message || 'No se pudo actualizar la contraseña.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Cambiar mi contraseña" onClose={saving ? () => {} : onClose}>
      {done ? (
        <div className="space-y-5">
          <Alert type="success">
            Contraseña actualizada correctamente. Por seguridad se cerraron tus otras sesiones;
            esta sesión continúa activa.
          </Alert>
          <button type="button" onClick={onClose} className="btn-touch w-full bg-brand-600 hover:bg-brand-700 text-white">
            <CheckCircle2 className="w-5 h-5" />
            Entendido
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <Alert type="error">{error}</Alert>}

          <div>
            <label htmlFor="cp-actual" className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Contraseña actual
            </label>
            <input
              id="cp-actual"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="current-password"
              value={actual}
              onChange={(e) => setActual(e.target.value)}
              className={inputClass}
              placeholder="••••••"
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="cp-nueva" className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Nueva contraseña (mín. 6 caracteres)
            </label>
            <input
              id="cp-nueva"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              maxLength={72}
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
              className={inputClass}
              placeholder="••••••"
            />
          </div>

          <div>
            <label htmlFor="cp-confirmar" className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Confirmar nueva contraseña
            </label>
            <input
              id="cp-confirmar"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              maxLength={72}
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
              className={inputClass}
              placeholder="••••••"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-brand-700"
          >
            {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showPasswords ? 'Ocultar contraseñas' : 'Mostrar contraseñas'}
          </button>

          <p className="text-xs text-slate-500">
            Al cambiar la contraseña se invalidarán tus sesiones abiertas en otros dispositivos.
          </p>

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
              <KeyRound className="w-5 h-5" />
              {saving ? 'Guardando...' : 'Actualizar contraseña'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
