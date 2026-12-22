import { Modal } from './Modal';

/** Diálogo de confirmación para acciones que afectan la operación del local. */
export function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      title={title}
      onClose={busy ? () => {} : onCancel}
      footer={
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} disabled={busy} className="btn-touch btn-ghost">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`btn-touch text-white ${
              danger
                ? 'bg-gradient-to-b from-rose-500 to-rose-600 shadow-[0_14px_28px_-12px_rgba(225,29,72,0.55)] hover:from-rose-600 hover:to-rose-700'
                : 'btn-primary'
            }`}
          >
            {busy ? 'Procesando...' : confirmLabel}
          </button>
        </div>
      }
    >
      <p className="font-medium leading-relaxed text-ink-700">{message}</p>
    </Modal>
  );
}
