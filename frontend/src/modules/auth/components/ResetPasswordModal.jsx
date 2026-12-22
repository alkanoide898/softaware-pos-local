import { useState } from 'react';
import { KeyRound, Eye, EyeOff } from 'lucide-react';
import { Modal } from '../../../shared/components/Modal';
import { Alert } from '../../../shared/components/Alert';

const inputClass =
  'w-full px-4 py-3 text-base rounded-xl border border-slate-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none';

/** Restablecimiento de contraseña de otro usuario por parte de un administrador. */
export function ResetPasswordModal({ user, onSave, onClose }) {
  const [password, setPassword] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!password || !confirmar) {
      setError('Completa ambos campos.');
      return;
    }
    if (password.length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (password.length > 72) {
      setError('La nueva contraseña no puede superar los 72 caracteres.');
      return;
    }
    if (password !== confirmar) {
      setError('La confirmación no coincide con la nueva contraseña.');
      return;
    }

    setSaving(true);
    try {
      await onSave(password);
      onClose();
    } catch (err) {
      setError(err.message || 'No se pudo restablecer la contraseña.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={`Restablecer contraseña: @${user.username}`} onClose={saving ? () => {} : onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert type="error">{error}</Alert>}

        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
          Se cerrarán todas las sesiones activas de <strong>{user.nombre}</strong>. Deberá iniciar
          sesión nuevamente con la nueva contraseña.
        </div>

        <div>
          <label htmlFor="reset-pass-nueva" className="block text-xs font-semibold text-slate-600 uppercase mb-1">
            Nueva contraseña (mín. 6 caracteres)
          </label>
          <input
            id="reset-pass-nueva"
            type={showPasswords ? 'text' : 'password'}
            autoComplete="new-password"
            maxLength={72}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
            placeholder="••••••"
            autoFocus
          />
        </div>

        <div>
          <label htmlFor="reset-pass-confirmar" className="block text-xs font-semibold text-slate-600 uppercase mb-1">
            Confirmar nueva contraseña
          </label>
          <input
            id="reset-pass-confirmar"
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
            {saving ? 'Guardando...' : 'Restablecer contraseña'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
